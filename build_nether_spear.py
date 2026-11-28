import base64
import json
import os
import shutil
import subprocess
import zipfile

MOD_ID = "netherspear"
VERSION = "1.0.0"
JAR_NAME = f"NetherSpearMod-{VERSION}.jar"

ROOT_DIR = r"D:\NetherSpearMod_Install"
BBMODEL_PATH = r"C:\Users\pedin\Downloads\Neather_spear.bbmodel"
BUILD_CLASSES_DIR = os.path.join(ROOT_DIR, "build", "classes_26_2")
SRC_JAVA_DIR = os.path.join(ROOT_DIR, "src", "main", "java")
SRC_RES_DIR = os.path.join(ROOT_DIR, "src", "main", "resources")
OUTPUT_JAR = os.path.join(ROOT_DIR, "mods", JAR_NAME)

JAVAC = r"C:\Users\pedin\AppData\Roaming\.minecraft\runtime\java-runtime-epsilon\windows-x64\java-runtime-epsilon\bin\javac.exe"
CP_FILE = os.path.join(ROOT_DIR, "cp_26_2.txt")

DESTINATIONS = [
    r"C:\Users\pedin\AppData\Roaming\.minecraft\instances\mod test\mods",
]


def export_bbmodel_assets():
    with open(BBMODEL_PATH, "r", encoding="utf-8") as f:
        bb = json.load(f)

    # Extract embedded texture (crimson_lance.png)
    tex = bb["textures"][0]
    src = tex["source"]
    if "," in src:
        src = src.split(",", 1)[1]
    tex_bytes = base64.b64decode(src)

    tex_out = os.path.join(SRC_RES_DIR, "assets", MOD_ID, "textures", "item", "crimson_lance.png")
    os.makedirs(os.path.dirname(tex_out), exist_ok=True)
    with open(tex_out, "wb") as f:
        f.write(tex_bytes)
    print(f"Exported texture: {tex_out} ({len(tex_bytes)} bytes)")

    # Convert Blockbench elements to Minecraft Java item JSON model
    elements = []
    for el in bb["elements"]:
        if not el.get("export", True):
            continue
        faces = {}
        for face_name, face_data in el["faces"].items():
            if face_data.get("texture") is None:
                continue
            face_obj = {
                "uv": face_data["uv"],
                "texture": f"#{face_data['texture']}",
            }
            if face_data.get("rotation"):
                face_obj["rotation"] = face_data["rotation"]
            faces[face_name] = face_obj
        mc_el = {
            "name": el["name"],
            "from": el["from"],
            "to": el["to"],
            "faces": faces,
        }
        if el.get("shade") is False:
            mc_el["shade"] = False
        elements.append(mc_el)

    display = dict(bb.get("display", {}))
    display.update({
        "thirdperson_righthand": {
            "rotation": [0, -90, -24],
            "translation": [0.0, 1.5, 4.0],
            "scale": [2.05, 2.05, 2.4],
        },
        "thirdperson_lefthand": {
            "rotation": [0, 90, 24],
            "translation": [0.0, 1.5, 4.0],
            "scale": [2.05, 2.05, 2.4],
        },
        "firstperson_righthand": {
            "rotation": [0, -90, 18],
            "translation": [2.2, 0.2, -2.5],
            "scale": [1.15, 1.15, 1.3],
        },
        "firstperson_lefthand": {
            "rotation": [0, 90, -18],
            "translation": [2.2, 0.2, -2.5],
            "scale": [1.15, 1.15, 1.3],
        },
        "ground": {
            "rotation": [0, 0, 45],
            "translation": [0.5, 2.8, 0.25],
            "scale": [1.65, 1.65, 1.9],
        },
        "gui": {
            "rotation": [0, 0, -45],
            "translation": [-2.1, -2.1, 0],
            "scale": [1.45, 1.45, 1.0],
        },
    })

    model_json = {
        "credit": "Made with Blockbench - Neather Spear (from Neather_spear.bbmodel)",
        "ambientocclusion": bb.get("ambientocclusion", True),
        "gui_light": "front" if bb.get("front_gui_light", True) else "side",
        "textures": {
            "0": f"{MOD_ID}:item/crimson_lance",
            "particle": f"{MOD_ID}:item/crimson_lance",
        },
        "elements": elements,
        "display": display,
    }

    model_out = os.path.join(SRC_RES_DIR, "assets", MOD_ID, "models", "item", "nether_spear.json")
    os.makedirs(os.path.dirname(model_out), exist_ok=True)
    with open(model_out, "w", encoding="utf-8") as f:
        json.dump(model_json, f, indent=2)
    print(f"Exported 3D model: {model_out} ({len(elements)} elements)")


def compile_java():
    if os.path.exists(BUILD_CLASSES_DIR):
        shutil.rmtree(BUILD_CLASSES_DIR)
    os.makedirs(BUILD_CLASSES_DIR, exist_ok=True)

    java_sources = []
    for root, _, files in os.walk(SRC_JAVA_DIR):
        for fname in files:
            if fname.endswith(".java"):
                java_sources.append(os.path.join(root, fname))

    compile_cmd = [JAVAC, f"@{CP_FILE}"] + java_sources
    subprocess.check_call(compile_cmd)
    print(f"Compiled {len(java_sources)} Java files successfully.")


def package_jar():
    os.makedirs(os.path.dirname(OUTPUT_JAR), exist_ok=True)

    manifest_mf = (
        "Manifest-Version: 1.0\r\n"
        "Implementation-Title: Nether Spear Mod\r\n"
        f"Implementation-Version: {VERSION}\r\n"
        "MixinConfigs: netherspear.mixins.json\r\n\r\n"
    )

    with zipfile.ZipFile(OUTPUT_JAR, "w", compression=zipfile.ZIP_DEFLATED) as z:
        z.writestr("META-INF/MANIFEST.MF", manifest_mf)

        for root, _, files in os.walk(BUILD_CLASSES_DIR):
            for fname in files:
                full_path = os.path.join(root, fname)
                rel_path = os.path.relpath(full_path, BUILD_CLASSES_DIR)
                z.write(full_path, rel_path.replace(os.sep, "/"))

        for root, _, files in os.walk(SRC_RES_DIR):
            for fname in files:
                full_path = os.path.join(root, fname)
                rel_path = os.path.relpath(full_path, SRC_RES_DIR)
                z.write(full_path, rel_path.replace(os.sep, "/"))

        for root, _, files in os.walk(SRC_JAVA_DIR):
            for fname in files:
                full_path = os.path.join(root, fname)
                rel_path = os.path.relpath(full_path, SRC_JAVA_DIR)
                z.write(full_path, f"src/{rel_path.replace(os.sep, '/')}")

    print(f"JAR created: {OUTPUT_JAR} ({os.path.getsize(OUTPUT_JAR)} bytes)")

    for dest in DESTINATIONS:
        os.makedirs(dest, exist_ok=True)
        target = os.path.join(dest, JAR_NAME)
        shutil.copy2(OUTPUT_JAR, target)
        print(f"Copied to: {target}")


if __name__ == "__main__":
    export_bbmodel_assets()
    compile_java()
    package_jar()
