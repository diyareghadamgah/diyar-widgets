#!/data/data/com.termux/files/usr/bin/bash
set -e
APP="$(cd "$(dirname "$0")" && pwd)"
command -v python >/dev/null || pkg install -y python
cat > "$PREFIX/bin/taghvim" <<EOF
#!$PREFIX/bin/bash
if (exec 3<>/dev/tcp/127.0.0.1/8000) 2>/dev/null; then
  termux-open-url http://127.0.0.1:8000/; exit 0
fi
( sleep 1; termux-open-url http://127.0.0.1:8000/ ) &
echo "تقویم روشن شد. برای خاموش کردن Ctrl+C را بزنید."
exec python -m http.server 8000 --bind 127.0.0.1 --directory "$APP"
EOF
chmod +x "$PREFIX/bin/taghvim"
echo "نصب شد. حالا بنویسید: taghvim"
