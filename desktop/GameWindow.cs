using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

namespace RadonAI;

/// <summary>Takes a picture of the Roblox window, and only that window. It never copies the screen, so other windows can't end up in it.</summary>
public static class GameWindow
{
    private const int MostWide = 1024;

    public static (byte[] Jpg, int W, int H) Picture()
    {
        IntPtr game = Find(out bool small, out bool hidden);
        if (game == IntPtr.Zero) throw new Say(small ? "Roblox is minimized. Open its window and try again." : hidden ? "Roblox is only running in the background. Join a game first." : "Roblox isn’t open.");
        GetClientRect(game, out var r);
        using var full = new Bitmap(r.Right, r.Bottom, PixelFormat.Format24bppRgb);
        using (var g = Graphics.FromImage(full))
        {
            IntPtr dc = g.GetHdc();
            bool ok = PrintWindow(game, dc, 3); // 1 = without the title bar, 2 = also what the graphics card draws
            g.ReleaseHdc(dc);
            if (!ok) throw new Say("Windows didn’t let Radon take the picture.");
        }
        double k = Math.Min(1, (double)MostWide / full.Width);
        int w = Math.Max(1, (int)(full.Width * k)), h = Math.Max(1, (int)(full.Height * k));
        using var fit = new Bitmap(w, h, PixelFormat.Format24bppRgb);
        using (var g = Graphics.FromImage(fit)) { g.InterpolationMode = InterpolationMode.HighQualityBicubic; g.DrawImage(full, 0, 0, w, h); }
        if (Black(fit)) throw new Say("The picture came out black. If Roblox is in full screen, make it a normal window and try again.");
        using var to = new MemoryStream();
        using var how = new EncoderParameters(1);
        how.Param[0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, 72L);
        fit.Save(to, ImageCodecInfo.GetImageEncoders().First(c => c.FormatID == ImageFormat.Jpeg.Guid), how);
        return (to.ToArray(), w, h);
    }

    private static bool Black(Bitmap b)
    {
        for (int y = 0; y < 30; y++)
            for (int x = 0; x < 40; x++)
            {
                var c = b.GetPixel(x * (b.Width - 1) / 39, y * (b.Height - 1) / 29);
                if (c.R > 10 || c.G > 10 || c.B > 10) return false;
            }
        return true;
    }

    // Windows lists the front window first, so with two games open this takes the one on top.
    private static IntPtr Find(out bool minimized, out bool hidden)
    {
        var games = new HashSet<uint>();
        foreach (var p in Process.GetProcessesByName("RobloxPlayerBeta")) using (p) games.Add((uint)p.Id);
        IntPtr found = IntPtr.Zero;
        bool small = false;
        if (games.Count > 0)
            EnumWindows((h, _) =>
            {
                GetWindowThreadProcessId(h, out uint owner);
                if (!games.Contains(owner) || !IsWindowVisible(h)) return true;
                if (IsIconic(h)) { small = true; return true; }
                if (!GetClientRect(h, out var r) || r.Right < 200 || r.Bottom < 150) return true;
                found = h;
                return false;
            }, IntPtr.Zero);
        minimized = small;
        hidden = games.Count > 0;
        return found;
    }

    [StructLayout(LayoutKind.Sequential)] private struct Rect { public int Left, Top, Right, Bottom; }
    private delegate bool EachWindow(IntPtr window, IntPtr extra);
    [DllImport("user32.dll")] private static extern bool EnumWindows(EachWindow each, IntPtr extra);
    [DllImport("user32.dll")] private static extern uint GetWindowThreadProcessId(IntPtr window, out uint process);
    [DllImport("user32.dll")] private static extern bool IsWindowVisible(IntPtr window);
    [DllImport("user32.dll")] private static extern bool IsIconic(IntPtr window);
    [DllImport("user32.dll")] private static extern bool GetClientRect(IntPtr window, out Rect r);
    [DllImport("user32.dll")] private static extern bool PrintWindow(IntPtr window, IntPtr dc, uint flags);
}
