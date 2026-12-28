using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace RadonAI;

static class Program
{
    [STAThread]
    static void Main()
    {
        // The libraries are inside this exe. This has to be set before anything uses one, so the rest starts in its own method.
        AppDomain.CurrentDomain.AssemblyResolve += (_, e) =>
        {
            string name = new AssemblyName(e.Name).Name;
            foreach (var a in AppDomain.CurrentDomain.GetAssemblies()) if (a.GetName().Name == name) return a;
            byte[]? lib = Inside("lib/" + name + ".dll");
            return lib == null ? null : Assembly.Load(lib);
        };
        Start();
    }

    /// <summary>A file that was put inside the exe when it was built.</summary>
    internal static byte[]? Inside(string name)
    {
        using Stream? s = Assembly.GetExecutingAssembly().GetManifestResourceStream(name);
        if (s == null) return null;
        using var copy = new MemoryStream();
        s.CopyTo(copy);
        return copy.ToArray();
    }

    [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.NoInlining)]
    private static void Start()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new MainForm());
    }
}

public class MainForm : Form
{
    private readonly WebView2 _web = new();

    public MainForm()
    {
        Text = "Radon AI";
        BackColor = Color.Black;
        ClientSize = new Size(1240, 860);
        MinimumSize = new Size(900, 640);
        StartPosition = FormStartPosition.CenterScreen;
        try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { /* keep default */ }

        _web.Dock = DockStyle.Fill;
        _web.DefaultBackgroundColor = Color.Black;
        Controls.Add(_web);

        Shown += async (_, _) => await StartAsync();
    }

    // Moved to a screen with another zoom level: Windows says how big the window should be there.
    protected override void WndProc(ref Message m)
    {
        base.WndProc(ref m);
        if (m.Msg != 0x02E0) return;
        var r = (Spot)System.Runtime.InteropServices.Marshal.PtrToStructure(m.LParam, typeof(Spot));
        Bounds = Rectangle.FromLTRB(r.Left, r.Top, r.Right, r.Bottom);
    }
    [System.Runtime.InteropServices.StructLayout(System.Runtime.InteropServices.LayoutKind.Sequential)] private struct Spot { public int Left, Top, Right, Bottom; }

    private async System.Threading.Tasks.Task StartAsync()
    {
        try
        {
            string root = Environment.GetEnvironmentVariable("RADON_DATA") ?? Path.Combine( // the first one is for testing
                Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "RadonAI");
            string dataDir = Path.Combine(root, "data");
            Directory.CreateDirectory(dataDir);

            // The page lives inside the exe and is served from memory, so no file on disk can block it, go stale or be edited.
            byte[] page = Program.Inside("app.html") ?? throw new InvalidOperationException("Bundled page not found.");

            // Microsoft's small starter for WebView2 is the one thing that has to be a real file.
            string starter = Path.Combine(root, "WebView2Loader.dll");
            byte[] dll = Program.Inside("WebView2Loader.dll")!;
            if (!File.Exists(starter) || new FileInfo(starter).Length != dll.Length) File.WriteAllBytes(starter, dll);
            CoreWebView2Environment.SetLoaderDllFolderPath(root);

            var env = await CoreWebView2Environment.CreateAsync(userDataFolder: dataDir);
            await _web.EnsureCoreWebView2Async(env);

            var core = _web.CoreWebView2;
            core.Settings.AreDefaultContextMenusEnabled = false;   // the app has its own right-click menu
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.AreBrowserAcceleratorKeysEnabled = false; // no ctrl+F, reload, etc.
            core.Settings.IsPasswordAutosaveEnabled = false;
            core.Settings.IsGeneralAutofillEnabled = false;

            // Open any real external links in the user's browser, not inside the app.
            core.NewWindowRequested += (_, e) =>
            {
                e.Handled = true;
                try { System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(e.Uri) { UseShellExecute = true }); }
                catch { /* ignore */ }
            };

            // The page asks for things by message: attach the executor, run a script, take a picture of the game. Only our own page is heard.
            var bridge = new Bridge(root);
            core.WebMessageReceived += async (_, e) =>
            {
                if (!e.Source.StartsWith("https://radon.local/", StringComparison.Ordinal)) return;
                var answer = new System.Text.Json.Nodes.JsonObject();
                try
                {
                    var m = System.Text.Json.Nodes.JsonNode.Parse(e.WebMessageAsJson)!;
                    int id = (int)m["id"]!;
                    try { answer = await bridge.Do(m["op"]?.ToString() ?? "", m); }
                    catch (Say s) { answer["error"] = s.Message; }
                    catch (Exception x) { answer["error"] = "That didn’t work: " + x.Message; }
                    answer["id"] = id;
                    core.PostWebMessageAsJson(answer.ToJsonString());
                }
                catch { /* not a message we understand, or the window is closing */ }
            };

            core.AddWebResourceRequestedFilter("https://radon.local/*", CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += (_, e) =>
            {
                bool home = new Uri(e.Request.Uri).AbsolutePath is "/" or "/index.html";
                e.Response = env.CreateWebResourceResponse(new MemoryStream(home ? page : Array.Empty<byte>()),
                    home ? 200 : 404, home ? "OK" : "Not Found", "Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store");
            };
            core.Navigate("https://radon.local/index.html");
        }
        catch (Exception ex)
        {
            MessageBox.Show(
                "Radon AI needs the Microsoft Edge WebView2 runtime, which is normally already on Windows.\r\n\r\n" +
                "Get it free from: https://developer.microsoft.com/microsoft-edge/webview2/\r\n\r\n" +
                "Details: " + ex.Message,
                "Radon AI", MessageBoxButtons.OK, MessageBoxIcon.Information);
        }
    }
}
