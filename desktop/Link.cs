using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace RadonAI
{

/// <summary>A problem worth telling the person about, in plain words.</summary>
public sealed class Say(string message) : Exception(message);

/// <summary>Talks to an executor's MCP server (the "Streamable HTTP" kind).</summary>
public sealed class Mcp : IDisposable
{
    private const string Version = "2025-06-18";
    private const int MostBytes = 24_000_000;
    private readonly HttpClient _http;
    private readonly Uri _url;
    private readonly string _name;
    private readonly string? _token;
    private string? _session, _version;
    private int _id;

    public Mcp(string name, string address, string? token)
    {
        _name = name;
        _url = Check(address);
        _token = string.IsNullOrWhiteSpace(token) ? null : token.Trim();
        if (_token != null && _token.Any(c => c < 33 || c > 126)) throw new Say("That token has a space or a strange letter in it. Copy it again.");
        ServicePointManager.Expect100Continue = false;
        var handler = new HttpClientHandler { UseProxy = !_url.IsLoopback, AllowAutoRedirect = false, UseCookies = false };
        // A program on this same computer can't have a real certificate. Anywhere else, it has to be a real one.
        if (_url.IsLoopback) handler.ServerCertificateCustomValidationCallback = (_, _, _, _) => true;
        _http = new HttpClient(handler) { Timeout = Timeout.InfiniteTimeSpan };
    }

    public static Uri Check(string address)
    {
        address = address.Trim();
        if (!address.Contains("://")) address = "http://" + address;
        if (!Uri.TryCreate(address, UriKind.Absolute, out var u) || u.UserInfo != "" || u.Scheme is not ("http" or "https")) throw new Say("That address isn’t right. It looks like http://127.0.0.1:8225/mcp");
        if (u.Scheme == "http" && !u.IsLoopback) throw new Say("That address isn’t on this computer. Radon only sends your token to this computer, or to an https address.");
        return u;
    }

    public async Task<JsonArray> Connect()
    {
        _session = _version = null;
        var hello = await Ask("initialize", new JsonObject
        {
            ["protocolVersion"] = Version,
            ["capabilities"] = new JsonObject(),
            ["clientInfo"] = new JsonObject { ["name"] = "Radon AI", ["version"] = "1.1.0" },
        }, 10);
        _version = hello?["protocolVersion"]?.GetValue<string>() ?? Version;
        await Post(new JsonObject { ["jsonrpc"] = "2.0", ["method"] = "notifications/initialized" }, null, 10);
        var tools = new JsonArray();
        string? next = null;
        for (int page = 0; page < 20; page++)
        {
            var r = await Ask("tools/list", next == null ? new JsonObject() : new JsonObject { ["cursor"] = next }, 15);
            foreach (var t in r?["tools"] as JsonArray ?? new JsonArray())
                if (t?["name"] is JsonValue n) tools.Add(new JsonObject { ["name"] = n.DeepClone(), ["about"] = Cut(t["description"]?.ToString(), 300), ["schema"] = t["inputSchema"]?.DeepClone() });
            next = r?["nextCursor"]?.GetValue<string>();
            if (string.IsNullOrEmpty(next)) break;
        }
        return tools;
    }

    public async Task<(string Text, bool Bad)> Call(string tool, JsonNode? args)
    {
        var p = new JsonObject { ["name"] = tool, ["arguments"] = args?.DeepClone() ?? new JsonObject() };
        JsonNode? r;
        try { r = await Ask("tools/call", p, 60); }
        catch (Forgotten) { await Connect(); r = await Ask("tools/call", p, 60); } // the executor was restarted
        var text = new StringBuilder();
        foreach (var c in r?["content"] as JsonArray ?? new JsonArray())
            if (c?["type"]?.ToString() == "text") text.AppendLine(c["text"]?.ToString());
        if (text.Length == 0 && r?["structuredContent"] is JsonNode s) text.Append(s.ToJsonString());
        return (text.ToString().Trim(), r?["isError"]?.GetValueKind() == JsonValueKind.True);
    }

    private sealed class Forgotten : Exception;

    private async Task<JsonNode?> Ask(string method, JsonNode args, int seconds)
    {
        int id = ++_id;
        var r = await Post(new JsonObject { ["jsonrpc"] = "2.0", ["id"] = id, ["method"] = method, ["params"] = args.DeepClone() }, id, seconds);
        if (r?["error"] is JsonNode e) throw new Say($"{_name} said: {Cut(e["message"]?.ToString() ?? e.ToJsonString(), 300)}");
        return r?["result"] ?? throw new Say($"{_name} answered with something Radon doesn’t understand.");
    }

    private async Task<JsonNode?> Post(JsonNode body, int? id, int seconds)
    {
        using var time = new CancellationTokenSource(TimeSpan.FromSeconds(seconds));
        try
        {
            using var q = new HttpRequestMessage(HttpMethod.Post, _url) { Content = new StringContent(body.ToJsonString(), Encoding.UTF8, "application/json") };
            q.Headers.Accept.ParseAdd("application/json");
            q.Headers.Accept.ParseAdd("text/event-stream");
            if (_token != null) q.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _token);
            if (_version != null) q.Headers.TryAddWithoutValidation("MCP-Protocol-Version", _version);
            if (_session != null) q.Headers.TryAddWithoutValidation("Mcp-Session-Id", _session);
            using var a = await _http.SendAsync(q, HttpCompletionOption.ResponseHeadersRead, time.Token);
            if (a.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden) throw new Say(_token == null ? $"{_name} wants a token. Copy it from {_name} and paste it here." : $"{_name} didn’t accept that token. Copy it from {_name} again.");
            if (a.StatusCode == HttpStatusCode.NotFound && _session != null) throw new Forgotten();
            if (id == null) return null;
            if (!a.IsSuccessStatusCode) throw new Say($"Something answered at that address, but not {_name}’s MCP ({(int)a.StatusCode}). Check the address.");
            if (a.Headers.TryGetValues("Mcp-Session-Id", out var s)) _session = s.First();
            using var stream = await InTime(a.Content.ReadAsStreamAsync(), time.Token);
            using var read = new StreamReader(stream, Encoding.UTF8);
            if (a.Content.Headers.ContentType?.MediaType != "text/event-stream") return Mine(await All(read, time.Token), id.Value);
            // An answer can also come as a stream of events. Ours is the one with our number on it.
            var data = new StringBuilder();
            int size = 0;
            while (await InTime(read.ReadLineAsync(), time.Token) is string line)
            {
                if ((size += line.Length) > MostBytes) throw new Say($"{_name} sent too much at once.");
                if (line.StartsWith("data:", StringComparison.Ordinal)) { data.Append(line.Substring(line.StartsWith("data: ", StringComparison.Ordinal) ? 6 : 5)).Append('\n'); continue; }
                if (line != "" || data.Length == 0) continue;
                var got = Mine(data.ToString(), id.Value);
                data.Clear();
                if (got != null) return got;
            }
            return data.Length > 0 ? Mine(data.ToString(), id.Value) : null;
        }
        catch (OperationCanceledException) { throw new Say($"{_name} took too long to answer."); }
        catch (HttpRequestException) { throw new Say($"Can’t reach {_name}. Is it open, and is its MCP turned on?"); }
        catch (Exception x) when (x is IOException or WebException or ObjectDisposedException) { throw new Say($"The connection to {_name} broke. Try again."); }
    }

    // Reading can't be cancelled by itself here, so this stops waiting when the time is up.
    private static async Task<T> InTime<T>(Task<T> work, CancellationToken stop)
    {
        var up = new TaskCompletionSource<bool>();
        using (stop.Register(() => up.TrySetResult(true)))
            if (await Task.WhenAny(work, up.Task) != work) { _ = work.ContinueWith(t => t.Exception, TaskScheduler.Default); throw new OperationCanceledException(); }
        return await work;
    }

    private async Task<string> All(StreamReader read, CancellationToken stop)
    {
        var all = new StringBuilder();
        var some = new char[16384];
        for (int n; (n = await InTime(read.ReadAsync(some, 0, some.Length), stop)) > 0;)
            if (all.Append(some, 0, n).Length > MostBytes) throw new Say($"{_name} sent too much at once.");
        return all.ToString();
    }

    private static JsonNode? Mine(string text, int id)
    {
        JsonNode? j;
        try { j = JsonNode.Parse(text); } catch (JsonException) { return null; }
        return (j is JsonArray many ? many.ToArray() : new[] { j }).FirstOrDefault(x => x is JsonObject o && o["id"]?.ToString() == id.ToString() && (o.ContainsKey("result") || o.ContainsKey("error")));
    }

    private static string? Cut(string? s, int most) => s == null || s.Length <= most ? s : s.Substring(0, most) + "…";
    public void Dispose() => _http.Dispose();
}

/// <summary>What the page inside the app may ask the Windows part to do. Nothing else gets through.</summary>
public sealed class Bridge(string folder)
{
    private readonly string _file = Path.Combine(folder, "executor.json");
    private Mcp? _mcp;

    public async Task<JsonObject> Do(string op, JsonNode m)
    {
        switch (op)
        {
            case "info":
            {
                var s = Saved();
                return new JsonObject { ["name"] = s?.Name, ["url"] = s?.Url, ["token"] = s?.Token != null };
            }
            case "connect":
            {
                string name = Text(m, "name", 24), url = Text(m, "url", 500), token = Text(m, "token", 4000);
                var old = Saved();
                // The page never gets the token back, so an empty box means "the one you saved", but only for the same address.
                if (token == "" && old != null && old.Url == Mcp.Check(url).ToString()) token = old.Token ?? "";
                var next = new Mcp(name == "" ? "Your executor" : name, url, token);
                JsonArray tools;
                try { tools = await next.Connect(); } catch { next.Dispose(); throw; }
                _mcp?.Dispose();
                _mcp = next;
                Save(new Known(name, Mcp.Check(url).ToString(), token == "" ? null : token));
                return new JsonObject { ["tools"] = tools };
            }
            case "off": _mcp?.Dispose(); _mcp = null; return new JsonObject();
            case "forget": _mcp?.Dispose(); _mcp = null; File.Delete(_file); return new JsonObject();
            case "call":
            {
                var (text, bad) = await (_mcp ?? throw new Say("Attach your executor first.")).Call(Text(m, "tool", 200), m["args"]);
                return new JsonObject { ["text"] = text, ["bad"] = bad };
            }
            case "shot":
            {
                var (jpg, w, h) = await Task.Run(GameWindow.Picture);
                return new JsonObject { ["image"] = "data:image/jpeg;base64," + Convert.ToBase64String(jpg), ["w"] = w, ["h"] = h };
            }
            default: throw new Say("Radon doesn’t know how to do that.");
        }
    }

    private static string Text(JsonNode m, string key, int most)
    {
        string s = m[key]?.ToString().Trim() ?? "";
        return s.Length <= most ? s : throw new Say("That’s too long.");
    }

    private sealed record Known(string Name, string Url, string? Token);

    // The token is saved locked by Windows, so only this person's Windows account can open it.
    private Known? Saved()
    {
        try
        {
            var j = JsonNode.Parse(File.ReadAllText(_file))!;
            string? locked = j["token"]?.ToString();
            return new Known(j["name"]!.ToString(), j["url"]!.ToString(), locked == null ? null : Encoding.UTF8.GetString(ProtectedData.Unprotect(Convert.FromBase64String(locked), null, DataProtectionScope.CurrentUser)));
        }
        catch { return null; }
    }

    private void Save(Known k) => File.WriteAllText(_file, new JsonObject
    {
        ["name"] = k.Name,
        ["url"] = k.Url,
        ["token"] = k.Token == null ? null : Convert.ToBase64String(ProtectedData.Protect(Encoding.UTF8.GetBytes(k.Token), null, DataProtectionScope.CurrentUser)),
    }.ToJsonString());
}
}

namespace System.Runtime.CompilerServices
{
    internal static class IsExternalInit { } // lets the older .NET understand "record"
}
