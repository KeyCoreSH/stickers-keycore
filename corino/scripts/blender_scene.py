"""Executar em um processo separado com blender --background --factory-startup --python scripts/blender_scene.py"""
from pathlib import Path
import sys
import bpy
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
dest=ROOT/'assets'/'Corino.blend'
if not bpy.app.background:
    raise RuntimeError('Execute em modo --background em uma nova instância do Blender.')
if dest.exists():
    raise FileExistsError(f'Já existe um projeto em {dest}. Mova-o antes de regerar.')
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name='Corino | KeyCore'
scene.render.fps=24
bpy.ops.import_scene.gltf(filepath=str(ROOT/'assets'/'Corino-Pelucia.glb'))
order=['wave','idle','listening','thinking','speaking','success','error','joy','curious','surprise','hug','sleep']
# Conservar as ações por objeto e reunir as faixas em uma sequência fácil de recortar.
for ob in list(scene.objects):
    anim=ob.animation_data
    if not anim or not anim.nla_tracks:
        continue
    actions={t.name:t.strips[0].action for t in anim.nla_tracks}
    assert set(actions)==set(order),ob.name
    anim.action=None
    for track in list(anim.nla_tracks):
        anim.nla_tracks.remove(track)
    seq=anim.nla_tracks.new()
    seq.name='Corino'
    for i,name in enumerate(order):
        strip=seq.strips.new(name,1+96*i,actions[name])
        strip.name=name
        strip.extrapolation='NOTHING'
        strip.blend_type='REPLACE'
        strip.use_auto_blend=False
        strip.blend_in=strip.blend_out=0
        assert abs(strip.frame_start-(1+96*i))<0.01
for i,name in enumerate(order):
    scene.timeline_markers.new(name,frame=1+96*i)
scene.frame_start=1
scene.frame_end=len(order)*96
scene.frame_set(29)
import bpy
# A superfície já projeta sombra. Evitar uma segunda camada de auto-oclusão.
for ob in scene.objects:
    if ob.name.endswith('_Fibras'):
        ob.visible_shadow=False
        ob.visible_diffuse=False
        ob.visible_glossy=False
mat=bpy.data.materials['Corino_Fios']
n=mat.node_tree.nodes
pbr=n.get('Principled BSDF')
pbr.inputs['Emission Strength'].default_value=.07
mat.node_tree.links.new(n.get('Color Attribute').outputs['Color'],pbr.inputs['Emission Color'])

studio=bpy.data.collections.new('Estúdio')
scene.collection.children.link(studio)
def place(data,xyz,aim=(0,0,1.16)):
    ob=bpy.data.objects.new(data.name,data)
    studio.objects.link(ob)
    ob.location=xyz
    ob.rotation_euler=(Vector(aim)-Vector(xyz)).to_track_quat('-Z','Y').to_euler()
    return ob
cam=bpy.data.cameras.new('Câmera principal')
cam.type='ORTHO'
cam.ortho_scale=2.75
scene.camera=place(cam,(.04,-7,1.31))
for name,xyz,power,size,tint in [
    ('Principal',(-3.2,-3.6,5.3),315,3.8,(1,.929,.888)),
    ('Preenchimento',(3,-2.1,2.9),122,3.25,(.799,.898,1)),
    ('Contorno',(1.2,2.2,4.1),212,2.8,(.822,.94,1))
]:
    lamp=bpy.data.lights.new(name,'AREA')
    lamp.energy=power*.61
    lamp.shape='DISK'
    lamp.size=size
    lamp.color=tint
    place(lamp,xyz)
world=bpy.data.worlds.new('Luz ambiente')
scene.world=world
world.use_nodes=True
world.node_tree.nodes.get('Background').inputs[1].default_value=.41
world.node_tree.nodes.get('Background').inputs[0].default_value=(.91,.92,1,1)
scene.render.engine='CYCLES'
scene.cycles.samples=64
scene.cycles.max_bounces=4
scene.cycles.use_denoising=False
scene.view_settings.view_transform='Standard'
scene.render.resolution_x=scene.render.resolution_y=1080
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.filepath='//renders/Corino-'
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.region_3d.view_perspective='CAMERA'
            space.overlay.show_overlays=False
            space.shading.type='SOLID'
            space.shading.color_type='VERTEX'
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=scene.camera
bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
