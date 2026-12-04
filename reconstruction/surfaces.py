"""Procedural surfaces separated by material and grain direction."""
import bpy


def rgb(code):
    values = [int(code[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in values)


def colored(name, code, roughness, *, metal=0, emission=None, weather=None):
    material = bpy.data.materials.new(name)
    color = rgb(code)
    material.diffuse_color = (*color, 1)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    link = material.node_tree.links.new
    shader = nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metal
    if emission:
        tint, strength = emission
        shader.inputs["Emission Color"].default_value = (*rgb(tint), 1)
        shader.inputs["Emission Strength"].default_value = strength
    if weather:
        scale, fine, anisotropy, power, strength = weather
        coordinates = nodes.new("ShaderNodeTexCoord")
        mapping = nodes.new("ShaderNodeVectorMath")
        mapping.operation = 'MULTIPLY'
        mapping.inputs[1].default_value = anisotropy
        link(coordinates.outputs["Object"], mapping.inputs[0])
        broad = nodes.new("ShaderNodeTexNoise")
        broad.inputs["Scale"].default_value = scale
        broad.inputs["Detail"].default_value = 3.2
        broad.inputs["Roughness"].default_value = .69
        link(mapping.outputs[0], broad.inputs["Vector"])
        ramp = nodes.new("ShaderNodeValToRGB")
        low, high = ramp.color_ramp.elements
        low.position, high.position = .23, .79
        low.color = (*(c * (1-power) for c in color), 1)
        high.color = (*(c * (1+power) + power * .005 for c in color), 1)
        link(broad.outputs["Fac"], ramp.inputs[0])
        link(ramp.outputs[0], shader.inputs["Base Color"])
        grain = nodes.new("ShaderNodeTexNoise")
        grain.inputs["Scale"].default_value = fine
        grain.inputs["Detail"].default_value = 2.1
        link(mapping.outputs[0], grain.inputs["Vector"])
        bump = nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = strength
        bump.inputs["Distance"].default_value = .037
        link(grain.outputs["Fac"], bump.inputs["Height"])
        link(bump.outputs["Normal"], shader.inputs["Normal"])
    return material


def build_materials():
    stone = (5.6, 51., (1.0, 1., 1.35), .45, .32)
    wood = (4.8, 24., (2.9, 2.9, .18), .52, .31)
    slate = (5., 62., (1.4, 1., .78), .42, .27)
    fabric = (5.9, 89., (1.3, 1.4, .82), .25, .23)
    materials = {}
    for family, colors, rough, texture in [
        ("ashlar", ["676b77", "666875", "777886", "5a606e", "81818c", "707482"], .79, stone),
        ("paver", ["7d7a82","757784","898590","686c7b","929097","7c7b85"], .82, stone),
        ("beam", ["373943", "3e3d46", "494952", "30323b"], .78, wood),
        ("plank", ["514e58", "5c5963", "676570", "4b4c58", "595864"], .82, wood),
        ("slate", ["343845","404451","434752","4b4b59","383d4b","51525f"], .73, slate),
        ("cloth", ["8a8591","918996","9d959e","85818d"], .90, fabric),
        ("ivy", ["bebbc3","a8a8b8","b7b2be","838795","c7c7c9","9199a0"], .68, None),
    ]:
        for i, tint in enumerate(colors):
            key = f"{family}{i}"
            materials[key] = colored(key, tint, rough, weather=texture)
    for name, tint, roughness in [
        ("mortar","33343f",.98), ("recess","262731",.93), ("cap","898792",.71),
        ("edge","575b69",.68), ("iron","373641",.41), ("bronze","756458",.49),
        ("cord","7b6f71",.87), ("ivy stem","6b6168",.86), ("vein","d3cbd1",.74),
        ("book","6b5b58",.77), ("paper","b0a097",.83),
        ("grass","7c7e77",.81), ("fruit","858277",.69), ("sack","93838c",.92),
        ("ceramic","c0b79e",.44), ("slate blue","5e8eb2",.33),
    ]:
        materials[name] = colored(name, tint, roughness, metal=.33 if name in {"iron","bronze"} else 0,
                                  weather=stone if name in {"mortar","cap","edge"} else None)
    materials["blue glass"] = colored("Blue pressed glass","34678d",.31,emission=("4e9ccd",.43))
    materials["warm glass"] = colored("Warm leaded glass","a3865e",.42,emission=("f4c27a",.64))
    materials["lantern glass"] = colored("Candle glass","ecbb71",.26,emission=("ffe3b0",2.5))
    materials["studio"] = colored("Matte studio floor","77757d",.82,emission=("777680",.59))
    return materials
