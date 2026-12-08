using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace SmartSaver
{
    public class PreviewForm : Form
    {
        [DllImport("user32.dll")]
        private static extern IntPtr SetParent(IntPtr hWndChild, IntPtr hWndNewParent);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern int SetWindowLong(IntPtr hWnd, int nIndex, IntPtr dwNewLong);

        [DllImport("user32.dll", SetLastError = true)]
        private static extern int GetWindowLong(IntPtr hWnd, int nIndex);

        [DllImport("user32.dll")]
        private static extern bool GetClientRect(IntPtr hWnd, out RECT lpRect);

        [StructLayout(LayoutKind.Sequential)]
        private struct RECT
        {
            public int Left;
            public int Top;
            public int Right;
            public int Bottom;
        }

        private readonly AppConfig _config;
        private readonly Timer _timer;

        public PreviewForm(IntPtr previewWndHandle)
        {
            _config = AppConfig.Load();
            this.FormBorderStyle = FormBorderStyle.None;
            this.DoubleBuffered = true;
            this.BackColor = Color.FromArgb(18, 24, 48);

            SetParent(this.Handle, previewWndHandle);
            SetWindowLong(this.Handle, -16, new IntPtr(GetWindowLong(this.Handle, -16) | 0x40000000));

            RECT parentRect;
            GetClientRect(previewWndHandle, out parentRect);
            this.Size = new Size(Math.Max(10, parentRect.Right - parentRect.Left), Math.Max(10, parentRect.Bottom - parentRect.Top));
            this.Location = new Point(0, 0);

            _timer = new Timer();
            _timer.Interval = 1000;
            _timer.Tick += delegate { this.Invalidate(); };
            _timer.Start();
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            base.OnPaint(e);
            Graphics g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;

            using (LinearGradientBrush bg = new LinearGradientBrush(this.ClientRectangle, Color.FromArgb(20, 26, 56), Color.FromArgb(49, 36, 94), 45f))
            {
                g.FillRectangle(bg, this.ClientRectangle);
            }

            int w = this.ClientSize.Width;
            int h = this.ClientSize.Height;

            // Mini cute Pokemon head icon (Pikachu yellow)
            int cx = w / 2;
            int cy = (int)(h * 0.34);
            int r = Math.Max(10, Math.Min(w, h) / 6);

            using (SolidBrush bodyBrush = new SolidBrush(Color.FromArgb(253, 224, 71)))
            using (SolidBrush tipBrush = new SolidBrush(Color.FromArgb(30, 27, 24)))
            using (SolidBrush cheekBrush = new SolidBrush(Color.FromArgb(239, 68, 68)))
            {
                Point[] leftEar = { new Point(cx - r, cy - r / 3), new Point(cx - r - 4, cy - r - 7), new Point(cx - r / 4, cy - r + 2) };
                Point[] rightEar = { new Point(cx + r, cy - r / 3), new Point(cx + r + 4, cy - r - 7), new Point(cx + r / 4, cy - r + 2) };
                g.FillPolygon(bodyBrush, leftEar);
                g.FillPolygon(bodyBrush, rightEar);
                g.FillEllipse(bodyBrush, cx - r, cy - r, r * 2, r * 2);

                int cr = Math.Max(3, r / 3);
                g.FillEllipse(cheekBrush, cx - r + 2, cy + 1, cr, cr);
                g.FillEllipse(cheekBrush, cx + r - cr - 2, cy + 1, cr, cr);

                g.FillEllipse(tipBrush, cx - r / 2, cy - 3, 4, 4);
                g.FillEllipse(tipBrush, cx + r / 2 - 4, cy - 3, 4, 4);
            }

            string timeStr = DateTime.Now.ToString("HH : mm : ss");
            using (Font timeFont = new Font("Segoe UI", Math.Max(9f, h * 0.13f), FontStyle.Bold))
            using (Font subFont = new Font("Malgun Gothic", Math.Max(7f, h * 0.085f), FontStyle.Regular))
            using (SolidBrush whiteBrush = new SolidBrush(Color.White))
            using (SolidBrush accentBrush = new SolidBrush(Color.FromArgb(251, 191, 36)))
            {
                StringFormat sf = new StringFormat();
                sf.Alignment = StringAlignment.Center;
                g.DrawString(timeStr, timeFont, whiteBrush, new RectangleF(0, h * 0.56f, w, h * 0.24f), sf);
                g.DrawString("스마트세이버", subFont, accentBrush, new RectangleF(0, h * 0.78f, w, h * 0.2f), sf);
            }
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing && _timer != null)
            {
                _timer.Stop();
                _timer.Dispose();
            }
            base.Dispose(disposing);
        }
    }
}
