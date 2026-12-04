"""Build and render the Night Apothecary from code with Blender Cycles."""
import argparse
from math import cos, radians, sin
from pathlib import Path
from sys import argv

import bpy
from mathutils import Vector

from geom import Mesh
from layout import massing
from surfaces import build_materials


def aim(obj, point):
    obj.rotation_euler = (Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()


def add_light(name, location, energy, color, size, point):
    source = bpy.data.lights.new(name, 'AREA')
    source.energy = energy
    source.color = color
    source.shape = 'DISK'
    source.size = size
    light = bpy.data.objects.new(name, source)
    bpy.context.scene.collection.objects.link(light)
    light.location = location
    aim(light,point)


def camera_at(name, target, azimuth, elevation, scale):
    az,el=radians(azimuth),radians(elevation)
    direction=Vector((sin(az)*cos(el),-cos(az)*cos(el),sin(el)))
    camera=bpy.data.cameras.new(name)
    camera.type='ORTHO'
    camera.ortho_scale=scale
    camera.clip_end=500
    obj=bpy.data.objects.new(name,camera)
    bpy.context.scene.collection.objects.link(obj)
    obj.location=target+direction*36
    aim(obj,target)
    return obj


def studio(scene, materials, *, alternate=False, transparent=False):
    world = bpy.data.worlds.new("Neutral studio")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (.31,.34,.40,1)
    world.node_tree.nodes["Background"].inputs[1].default_value = .38
    scene.world = world
    if not transparent:
        floor=Mesh("Matte studio floor")
        floor.block(-200,-200,-.23,400,400,.25,"studio",bevel=0)
        floor.finish(materials,scene.collection)
    target=Vector((-.05,.42,4.49))
    main=camera_at("Locked reference camera",target,30,14.5,18.1)
    side=camera_at("Side inspection camera",target,53,19,18.8)
    scene.camera=side if alternate else main
    add_light("Broad upper-left key",(-6.8,-9.6,15.2),2350,(1.0,.925,.86),7.2,(0,0,4))
    add_light("Cool camera-right bounce",(8,-4.5,9),630,(.79,.86,1),8.6,(.8,.3,4))
    add_light("Soft roof edge",(-4.5,8.5,13.3),1500,(.78,.85,1),8,(0,1.3,5))


def cli():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--output",type=Path,required=True)
    p.add_argument("--width",type=int,default=1280)
    p.add_argument("--samples",type=int,default=32)
    p.add_argument("--massing",action="store_true")
    p.add_argument("--transparent",action="store_true")
    p.add_argument("--alternate",action="store_true")
    p.add_argument("--blend",type=Path)
    p.add_argument("--device",choices=("CPU","METAL"),default="CPU")
    return p.parse_args(argv[argv.index("--")+1:] if "--" in argv else None)


def run():
    args=cli()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    mats=build_materials()
    collection=bpy.data.collections.new("The Night Apothecary")
    scene.collection.children.link(collection)
    if args.massing:
        mesh=Mesh("Massing study")
        massing(mesh)
        mesh.finish(mats,collection)
    else:
        from architecture import build_architecture
        from dressing import dress
        build_architecture(mats,collection)
        dress(mats,collection)
    studio(scene,mats,alternate=args.alternate,transparent=args.transparent)
    scene.render.engine='CYCLES'
    scene.cycles.device='CPU'
    if args.device=='METAL':
        prefs=bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type='METAL'
        prefs.get_devices()
        for device in prefs.devices:
            device.use=device.type=='METAL'
        if not any(device.use for device in prefs.devices):
            raise RuntimeError("Blender did not find an available Metal device. Use --device CPU.")
        scene.cycles.device='GPU'
    scene.cycles.samples=args.samples
    scene.cycles.use_adaptive_sampling=True
    scene.cycles.adaptive_threshold=.055 if args.samples>=30 else .11
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=6
    scene.cycles.diffuse_bounces=3
    scene.cycles.glossy_bounces=2
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.view_settings.exposure=.3
    scene.render.resolution_x=args.width
    scene.render.resolution_y=round(args.width*2/3)
    scene.render.resolution_percentage=100
    scene.render.film_transparent=args.transparent
    scene.render.image_settings.file_format='PNG'
    scene.render.image_settings.color_mode='RGBA' if args.transparent else 'RGB'
    scene.render.image_settings.compression=28
    args.output.parent.mkdir(parents=True,exist_ok=True)
    if args.blend:
        args.blend.parent.mkdir(parents=True,exist_ok=True)
        for obj in bpy.context.selected_objects:
            obj.select_set(False)
        for workspace in bpy.data.workspaces:
            for screen in workspace.screens:
                for area in screen.areas:
                    if area.type=='VIEW_3D':
                        area.spaces.active.region_3d.view_perspective='CAMERA'
        bpy.context.preferences.filepaths.save_version=0
        scene.render.filepath="//night-apothecary-render.png"
        render_device=scene.cycles.device
        scene.cycles.device='CPU'
        bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()),compress=True)
        scene.cycles.device=render_device
    scene.render.filepath=str(args.output.resolve())
    bpy.ops.render.render(write_still=True)


if __name__=="__main__":
    run()
