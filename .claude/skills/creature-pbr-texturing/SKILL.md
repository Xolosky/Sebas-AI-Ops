---
name: creature-pbr-texturing
description: Texture creature skin, scales, membranes (wings, fins, webbing) and plant tissue (leaves, petals, bark-like skin) as PBR materials in Blender. Covers sRGB albedo with no baked lighting, Non-Color roughness and tangent-space normals wired through a Normal Map node, subsurface scattering tuned to tissue thickness and object scale, and a verification pass for UVs, seams, relief and subsurface under neutral, grazing and backlit light. Use when texturing, shading or debugging the look of organic creature materials in Blender.
license: MIT
---

# Creature PBR texturing (Blender)

Workflow for organic tissue: **skin, scales, membranes, plant tissue**. The rules come from the official
Blender manual (links in [References](#references)); numbers marked *starting point* are artistic defaults,
not measured values, and must be judged in renders.

Run Blender work through whatever execution route the session already has (Blender GUI instructions, `bpy`
scripts, or an existing Blender MCP). Do not install dependencies or configure an MCP for this skill without
asking the user first.

## 0. Principles

1. **Albedo is color only.** No baked light, shadow, AO, specular or rim light in the base color.
2. **Data maps are not colors.** Roughness, normal, height, thickness and masks are `Non-Color`.
3. **Normals go through a Normal Map node**, never straight into the BSDF Normal socket.
4. **Subsurface follows physical scale.** Radius x Scale is a distance in scene units; it must make sense
   against the tissue thickness and the size of the object.
5. **Nothing is "done" until it has been seen under three lights** (section 6).

## 1. Prepare

- Apply scale (`Ctrl+A > Scale`) so texel density, bump distance and subsurface scale are predictable.
- Set the scene unit scale deliberately (default: 1 unit = 1 m). Subsurface Scale is expressed in these units.
- Decide texture set per tissue, one material slot per tissue type (skin, scale plates, membrane, plant, eyes/claws
  separately). Do not average different tissues into one map set.
- Fix UVs first (section 2). Re-baking after a UV change wastes every map.

## 2. UVs and seams (before any painting or baking)

- Place seams where they hide: under belly/armpits, along spine ridges, behind fins and wing-arm junctions,
  inside leaf midribs or stem joins, between scale rows rather than across a scale.
- Keep one consistent texel density across the creature (UV Editor: select all, *UV > Average Island Scale*,
  or compare with a checker). Heads and hands usually get more than flanks.
- Avoid mirrored/overlapped islands for anything that carries unique albedo or a baked normal map. Mirrored UVs
  flip the tangent basis and show a visible seam in the normal relief; if mirroring is unavoidable for budget
  reasons, check the mirror line at grazing light (section 6).
- Leave island margin for the bake padding (start around 8-16 px at 2K, more for 4K+ and for mip-heavy realtime
  targets). Membranes and leaves need margin around thin islands, or colors bleed across edges.
- Membranes and leaves are double-sided surfaces: unwrap as flat sheets with correct, non-flipped normals.
  Recalculate normals outside before baking.

Quick UV audit with a generated test image (no external files):

```python
import bpy
img = bpy.data.images.new("UV_Checker", 2048, 2048, generated_type='COLOR_GRID')
# Image Texture node on a temporary material -> inspect stretching, density jumps, mirrored text.
```

## 3. Albedo (Base Color), colour space sRGB

- Image Texture node, **Color Space: sRGB** (the default for color images).
- Paint or bake **diffuse color only**. In a Cycles bake use *Diffuse* with only the **Color** contribution
  enabled (Direct/Indirect off). If an AO or cavity pass is wanted, keep it in a separate data map, not in albedo.
- Remove baked lighting from photo/scan/AI-generated sources before use: flatten shadows, remove highlights and
  directional gradients. If it cannot be removed cleanly, repaint that area.
- Practical value discipline (common PBR practice, not a Blender rule): avoid pure black and pure white albedo;
  keep dark skins and scales above near-black and bright tissue (petals, pale belly) below near-white, so
  lighting changes can still read.
- Variation lives in color: pigment patches, mottling, vein tint, belly-to-back gradient, scale-to-scale
  hue shifts. Keep micro-detail in roughness and normal, not in painted shadow.
- Principled BSDF **Metallic = 0** for organic tissue. Iridescent or metallic-looking scales are done with
  roughness, specular *Tint*, Coat or Thin Film inputs, not by making albedo metallic, unless the creature is
  intentionally metallic.

## 4. Roughness and normal

### Roughness (Non-Color)

- Image Texture, **Color Space: Non-Color**, output `Color` -> Principled **Roughness**.
- Per tissue *starting points*: skin 0.45-0.65 (lower on lips, nostrils, wet areas); keratin scales 0.3-0.6 with
  scale-edge and cavity variation; membranes 0.35-0.55 with fine vein/capillary breakup; leaves 0.35-0.55 on top
  surface, rougher underside; wet/mucous areas 0.05-0.25.
- Roughness varies at two scales: macro (region: dry back vs wet mouth) and micro (pores, scale grain).

### Normal map (tangent space, Non-Color)

- Image Texture, **Color Space: Non-Color**.
- Wire: `Image Texture (Color)` -> `Normal Map (Color)`, and `Normal Map (Normal)` -> Principled **Normal**.
  Never connect the image directly to the BSDF Normal socket.
- Normal Map node: **Space = Tangent**, **UV Map = the same UV map used by the Image Texture node**. The manual
  states tangent-space maps need matching UV coordinates and the Non-Color mode to give correct results.
- Convention: Blender uses **OpenGL** (green/Y up). For maps authored with the **DirectX** convention
  (Y down) invert the green channel (Separate Color > invert G > Combine Color) or re-export in OpenGL.
- Use **Strength** on the Normal Map node for overall relief intensity; tune against the grazing-light check.
- Large relief (scale plates, horns, ridges) belongs in geometry/displacement or a high-to-low bake; the normal
  map carries mid and fine detail (pores, wrinkles, scale grain). For a height texture instead of a normal map
  use a **Bump** node (Height, Strength, Distance), also feeding the BSDF Normal.
- Baked normals: bake high-poly -> low-poly **Normals, tangent space** onto the *final* UVs with the *final*
  tangent basis (same UV map name), and with a cage or sensible extrusion. Do not alter UVs or mirror islands
  afterwards.

```python
import bpy

def tex(nodes, path, colorspace):
    n = nodes.new("ShaderNodeTexImage")
    n.image = bpy.data.images.load(path)
    n.image.colorspace_settings.name = colorspace      # "sRGB" or "Non-Color"
    return n

mat = bpy.data.materials.new("CRE_Skin"); mat.use_nodes = True
nt, nodes = mat.node_tree, mat.node_tree.nodes
bsdf = nodes["Principled BSDF"]

albedo = tex(nodes, "//tex/skin_albedo.png", "sRGB")
rough  = tex(nodes, "//tex/skin_roughness.png", "Non-Color")
normal = tex(nodes, "//tex/skin_normal.png", "Non-Color")

nmap = nodes.new("ShaderNodeNormalMap")
nmap.space = "TANGENT"
nmap.uv_map = "UVMap"          # must match the UV map the textures use
nmap.inputs["Strength"].default_value = 1.0

nt.links.new(albedo.outputs["Color"], bsdf.inputs["Base Color"])
nt.links.new(rough.outputs["Color"],  bsdf.inputs["Roughness"])
nt.links.new(normal.outputs["Color"], nmap.inputs["Color"])
nt.links.new(nmap.outputs["Normal"],  bsdf.inputs["Normal"])
bsdf.inputs["Metallic"].default_value = 0.0
```

Socket names can differ between Blender versions. If a lookup fails, list them with
`[i.name for i in bsdf.inputs]` and adapt instead of guessing.

## 5. Subsurface scattering, matched to thickness and scale

The manual defines the controls (Principled BSDF > Subsurface):

- **Weight**: blend between diffuse and subsurface; "typically should be zero or one". Use a mask map (0/1 per
  region) rather than a global fractional weight, so thick opaque areas stay at 0.
- **Radius**: average scattering distance per RGB channel (X,Y,Z -> R,G,B); red scatters deepest in skin.
- **Scale**: multiplier on the radius, in scene units.
- **Method** (Cycles): *Random Walk* is accurate for thin and curved objects and needs closed meshes without
  overlapping faces or holes; *Random Walk (Skin)* adjusts the radius automatically from the color texture and
  keeps more surface detail; Christensen-Burley is an approximation that can converge faster.
- **Thin Wall** switches to a zero-thickness slab for papers, leaves and window sheets. In that mode Radius,
  Scale and Method are irrelevant (and in EEVEE set Thickness to 0 and Thickness Mode to Slab, per the manual).
- **Anisotropy** (Cycles): the manual cites about 0.8 as measured for skin.

### Sizing rule

Effective scatter distance = `Radius x Scale` (per channel, scene units). Choose it against the **local tissue
thickness `t`** (in the same units):

| Goal | Effective distance vs thickness |
|---|---|
| Opaque, soft-edged look (thick skin, bulk muscle under skin) | well below `t` (about 0.05-0.3 x `t`) |
| Visible translucency at edges, ears, fingers, thin scales | about 0.3-1 x `t` |
| Light passes through (membranes, leaves, petals, wing webbing) | at or above `t`; consider Thin Wall |

Then scale with the object: if the creature is resized, rescale Subsurface Scale by the same factor. A giant
dragon and a gecko with the same Scale value will look wrong in one of them.

Per tissue *starting points* (verify in renders, thickness in real units, objects at 1 unit = 1 m):

| Tissue | Weight | Radius (R,G,B) | Scale | Notes |
|---|---|---|---|---|
| Skin (mammal/humanoid) | 1 on skin, 0 on nails/horn | about (1.0, 0.35, 0.2) or Random Walk (Skin) | 0.5-3 mm for a human-size head, proportional to size | Red scatters furthest; keep Specular IOR Level ~0.5; Anisotropy ~0.8 |
| Reptile/fish skin between scales | 0.0-1.0 mask | warm (1.0, 0.5, 0.3), narrow | 0.2-1 mm | Subtle; it softens interstitial skin only |
| Keratin scales, horn, claws | 0 or low | warm, narrow | 0.1-0.5 mm | Mostly specular/roughness driven; use a mask so plates stay opaque |
| Membrane (bat/dragon wing, fins) | 1, or Thin Wall | veins red/dark, membrane warm | at or above membrane thickness (about 0.2-1 mm) | Add thickness/vein mask; for real backlit glow also consider Translucent BSDF mixed in via a thickness map |
| Plant tissue (leaf, petal) | 1, or Thin Wall | green-yellow dominant (e.g. 0.6, 1.0, 0.25) | at or above leaf thickness (about 0.2-0.5 mm) | Thin Wall for single-sheet leaves; thick succulents use Random Walk |

Drive Weight and Scale from **maps** where thickness varies (ears thinner than skull, fin tips thinner than
roots, veins vs panels): a grayscale *thickness/SSS mask* (Non-Color) multiplied into Scale, and a 0/1 mask into
Weight.

```python
bsdf.subsurface_method = "RANDOM_WALK"        # or "RANDOM_WALK_SKIN" for skin (Cycles)
bsdf.inputs["Subsurface Weight"].default_value = 1.0
bsdf.inputs["Subsurface Radius"].default_value = (1.0, 0.35, 0.2)
bsdf.inputs["Subsurface Scale"].default_value  = 0.002   # 2 mm in a 1u = 1m scene
# Thin sheets: enable "Thin Wall" instead (the Radius/Scale/Method inputs are then ignored).
```

Cycles/EEVEE differences matter: Random Walk and its variants are Cycles-only in the manual. Judge final
subsurface in Cycles even if EEVEE is used for iteration.

## 6. Verification pass (required)

Set up one reusable test scene; **View Transform: Standard** for texture checks (avoids tone-mapping shifts that
hide albedo/roughness errors), then confirm once in the project's real view transform. Render each check at the
final camera distance and at a close-up distance. Save frames as evidence.

### Light setups

| Setup | Light | What it exposes |
|---|---|---|
| **Neutral** | Evenly lit studio or flat/overcast HDRI, no strong shadows (World color grey ~0.5-1.0 with a soft area light, or a neutral HDRI) | True albedo color and value range, color accidents, baked-in shading, texture resolution, UV stretching with a checker, seams in color |
| **Grazing (raking)** | One Sun/Spot light at roughly 5-15 degrees from the surface, rotated around the subject (check 2-3 directions) | Normal/bump relief, normal map intensity and orientation (inverted green looks like bumps turned into dents), tangent seams, mirrored-UV seams, stretched or low-res detail, roughness response on ridges |
| **Backlit (contre-jour)** | Strong light behind the subject (rim/Sun behind, camera facing it); repeat with the light behind a membrane or leaf | Subsurface and thin-wall translucency: ears, fingers, wing webbing, leaves; wrong Scale (nothing glows, or everything glows), thick areas that should stay opaque, vein masks |

### Checklist

UVs and seams
- [ ] Checker texture shows uniform square size across the body; no unexplained stretching or density jumps.
- [ ] Seams are not visible on the face, hands, or hero side; none cross scale plates or major veins.
- [ ] Mirror lines and island borders show no tangent seam at grazing light; no color bleeding at island edges
      (zoom to 200%).
- [ ] Normals face outward; membranes/leaves render correctly from both sides.

Albedo
- [ ] Neutral light: no recognisable shadows, highlights or AO baked into the color; values within a sensible range.
- [ ] Image color spaces audited (script below).

Relief
- [ ] Grazing light: relief reads at the expected scale from all light directions; not inverted; not flattened by
      the wrong colour space; Strength tuned; no faceting or banding from 8-bit normal maps (use 16-bit if banded).
- [ ] The same detail scale appears on both sides of seams.

Subsurface
- [ ] Backlit: translucency shows on thin tissue (ears, fin edges, membranes, leaf blades) and not on thick tissue.
- [ ] Effective distance scales sensibly with object size; changing object scale was followed by re-tuning Scale.
- [ ] No black or noisy patches (open meshes/overlaps under Random Walk; fix geometry or use Thin Wall).
- [ ] Skin red/orange bleed into shadow edges is subtle, not a glowing halo.

Audit script (colour spaces and wiring):

```python
import bpy

for mat in bpy.data.materials:
    if not mat.use_nodes: continue
    for n in mat.node_tree.nodes:
        if n.type == "TEX_IMAGE" and n.image:
            to_nmap = any(l.to_node.type == "NORMAL_MAP" for l in n.outputs["Color"].links)
            to_rough = any(l.to_socket.name == "Roughness" for l in n.outputs["Color"].links)
            to_base = any(l.to_socket.name == "Base Color" for l in n.outputs["Color"].links)
            cs = n.image.colorspace_settings.name
            if (to_nmap or to_rough) and cs != "Non-Color":
                print(f"[BAD] {mat.name}/{n.image.name}: data map is {cs}, must be Non-Color")
            if to_base and cs != "sRGB":
                print(f"[CHECK] {mat.name}/{n.image.name}: albedo is {cs}, expected sRGB")
        if n.type == "BSDF_PRINCIPLED":
            nin = n.inputs["Normal"]
            if nin.is_linked and nin.links[0].from_node.type != "NORMAL_MAP" \
               and nin.links[0].from_node.type != "BUMP":
                print(f"[BAD] {mat.name}: Normal is not fed by a Normal Map/Bump node")
        if n.type == "NORMAL_MAP" and n.space != "TANGENT":
            print(f"[CHECK] {mat.name}: Normal Map space is {n.space}")
```

## 7. Common faults

| Symptom | Likely cause | Fix |
|---|---|---|
| Normal relief looks washed out or wrong in lit areas | Normal map set to sRGB | Set image to Non-Color |
| Relief inverted (bumps read as dents) | DirectX-convention map used as OpenGL | Invert green channel |
| Visible hard seam in relief | Mirrored UVs, UV map mismatch on Normal Map node, or bake with different UVs | Set Normal Map UV Map to the baked UV; unmirror or move seam |
| Albedo shows fixed shadows when light moves | Baked lighting in color | Rebake Color-only or repaint |
| Skin looks like wax/glow everywhere | Subsurface Scale too large for the object scale, or Weight 1 on thick areas | Reduce Scale, use thickness mask |
| Subsurface has no visible effect | Scale far below thickness at render distance, or Weight 0, or Thin Wall set (ignores Radius/Scale) | Raise Scale; check mode |
| Leaves/wings opaque from behind | Single-sided shading or no transmission | Thin Wall, or mix in a Translucent BSDF with a thickness mask |
| Black/noisy SSS patches | Open mesh or overlapping faces under Random Walk | Repair geometry or use Thin Wall |

## References

Official Blender manual (`latest`; confirm the page matches the installed Blender version):

- Principled BSDF (Subsurface, Thin Wall, Specular inputs): https://docs.blender.org/manual/en/latest/render/shader_nodes/shader/principled.html
- Normal Map node (Space, Convention, UV Map): https://docs.blender.org/manual/en/latest/render/shader_nodes/displacement/normal_map.html
- Bump node: https://docs.blender.org/manual/en/latest/render/shader_nodes/displacement/bump.html
- Image Texture node: https://docs.blender.org/manual/en/latest/render/shader_nodes/textures/image.html
- Image settings / Color Space (Non-Color): https://docs.blender.org/manual/en/latest/editors/image/image_settings.html
- Color management / color spaces: https://docs.blender.org/manual/en/latest/render/color_management/color_spaces.html

Neighbouring skills in this repo (installed separately): `sculpt-models` (surface detail and bakes),
`model-characters` (UV and texturing handoff), `blender-image-to-3d` (bake and export gates).
