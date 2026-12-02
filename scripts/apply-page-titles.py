import pathlib

root = pathlib.Path(r"C:\Users\KS1Tuning\CoreCrm\web\src\app\(dashboard)")
for path in root.rglob("*.tsx"):
    text = path.read_text(encoding="utf-8")
    new = text.replace(
        'className="text-2xl font-bold text-foreground"',
        'className="page-title"',
    )
    new = new.replace(
        "bg-emerald-50 px-3 text-sm text-emerald-600",
        "bg-secondary px-3 text-sm text-brand-teal",
    )
    if new != text:
        path.write_text(new, encoding="utf-8")
        print(path.relative_to(root))
