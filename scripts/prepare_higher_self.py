"""Local Blender export + GLB quality gate. No uploads or external dependencies.
Run from a trusted Blender scene containing only approved avatar assets.
"""
import argparse
import json
import pathlib
import struct
import sys

MAX_BYTES = 20 * 1024 * 1024
MAX_VERTICES = 250000


def inspect_glb(path):
    path = pathlib.Path(path)
    if path.stat().st_size > MAX_BYTES:
        raise ValueError('GLB exceeds 20 MiB importer limit')
    data = path.read_bytes()
    if len(data) < 20 or struct.unpack_from('<III', data) != (0x46546C67, 2, len(data)):
        raise ValueError('Invalid GLB 2.0 header')
    size, kind = struct.unpack_from('<II', data, 12)
    if kind != 0x4E4F534A or size % 4 or 20 + size > len(data):
        raise ValueError('Invalid GLB JSON chunk')
    doc = json.loads(data[20:20 + size])
    if doc.get('asset', {}).get('version') != '2.0':
        raise ValueError('Invalid glTF version')
    if any('uri' in item for key in ('buffers', 'images') for item in doc.get(key, [])):
        raise ValueError('External or data URI resources are not accepted in this handoff')
    if doc.get('extensionsRequired'):
        raise ValueError('Required decoder extensions must be removed for the current importer')
    skins = doc.get('skins', [])
    if not skins or not any('skin' in n and 'mesh' in n for n in doc.get('nodes', [])):
        raise ValueError('A skinned humanoid is required')
    accessors = doc.get('accessors', [])
    vertices = 0
    for mesh in doc.get('meshes', []):
        for p in mesh.get('primitives', []):
            index = p.get('attributes', {}).get('POSITION')
            if type(index) is not int or not 0 <= index < len(accessors):
                raise ValueError('Missing position accessor')
            count = accessors[index].get('count')
            if type(count) is not int or count <= 0:
                raise ValueError('Invalid position count')
            vertices += count
    if not 0 < vertices <= MAX_VERTICES:
        raise ValueError('Invalid vertex budget')
    clips = [a.get('name', '') for a in doc.get('animations', [])]
    if not any('idle' in a.lower() or 'stand' in a.lower() for a in clips) or not any('walk' in a.lower() for a in clips):
        raise ValueError('Include named Idle and Walk clips')
    return {'bytes': len(data), 'mesh_position_vertices': vertices, 'skins': len(skins), 'clips': clips, 'validation': 'structural preflight only; verify textures, skinning, movement and visual quality in Playground'}


def export_avatar(output, collection):
    import bpy
    root = bpy.data.collections.get(collection)
    if root is None:
        raise ValueError('Named avatar collection not found')
    objects = [o for o in root.all_objects if o.type in {'MESH', 'ARMATURE', 'EMPTY'}]
    if not any(o.type == 'ARMATURE' for o in objects) or not any(o.type == 'MESH' for o in objects):
        raise ValueError('Select a collection containing a rig and meshes')
    if any(o.name not in bpy.context.view_layer.objects for o in objects):
        raise ValueError('Avatar collection must be in the active view layer')
    if output.exists():
        raise ValueError('Refusing to overwrite an existing model')
    output.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = next(o for o in objects if o.type == 'ARMATURE')
    result = bpy.ops.export_scene.gltf(filepath=str(output), export_format='GLB', use_selection=True, export_animations=True, export_skins=True, export_morph=True)
    if 'FINISHED' not in result:
        raise ValueError('Blender export did not finish')
    return inspect_glb(output)


def main():
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--check', type=pathlib.Path, help='Inspect an existing GLB without Blender')
    p.add_argument('--output', type=pathlib.Path, help='New GLB export path')
    p.add_argument('--collection', default='HigherSelf')
    p.add_argument('--rights-confirmed', action='store_true', help='Confirm rights and consent for this local export')
    a = p.parse_args(args)
    if a.check and not a.output:
        print(json.dumps(inspect_glb(a.check), indent=2))
    elif a.output and not a.check and a.rights_confirmed and a.output.suffix.lower() == '.glb':
        print(json.dumps(export_avatar(a.output.resolve(), a.collection), indent=2))
    else:
        p.error('Use --check FILE or --output FILE.glb --rights-confirmed inside Blender')


if __name__ == '__main__':
    main()
