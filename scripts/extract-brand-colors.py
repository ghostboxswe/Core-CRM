import re
import urllib.request

html = urllib.request.urlopen("https://coresupportsolutions.org/").read().decode("utf-8", errors="ignore")
css_urls = re.findall(r'https://[^"\']+\.css[^"\']*', html)
print("CSS URLs:")
for u in css_urls[:12]:
    print(" ", u)

globals_found = re.findall(r"--e-global-color-[a-z0-9]+:\s*[^;\"]+", html)
print("\nElementor globals in HTML:")
for g in globals_found[:20]:
    print(" ", g)

colors = set(re.findall(r"#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b", html))
print("\nHex in HTML:", sorted(colors))

# Fetch elementor post CSS if present
for u in css_urls:
    if "elementor" in u and "post" in u:
        try:
            css = urllib.request.urlopen(u).read().decode("utf-8", errors="ignore")
            css_colors = set(re.findall(r"#[0-9A-Fa-f]{6}\b", css))
            print(f"\nColors in {u.split('/')[-1]}:", sorted(css_colors)[:30])
            for line in css.splitlines():
                if "background" in line.lower() or "color:" in line.lower():
                    if "#" in line:
                        print(" ", line.strip()[:120])
        except Exception as e:
            print("err", e)
