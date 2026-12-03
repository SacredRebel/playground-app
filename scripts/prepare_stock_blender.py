"""Convert integrity-verified V4 stock pilots to editable Blender scenes locally.
Run only in a separate background Blender process. No network or personal data.
"""
import argparse
import hashlib
import json
from pathlib import Path
import sys

EXPECTED = {
    'aarav': '969942335975bd4ce4d584ca4e4754a61d11543a86fbb7fde7fc4e4566ba5274',
    'ananya': 'cff1cb68969865915e187adab414adf6f8aea4fa536ce186044b97f66cd76065',
}


def verify_inputs(source, target):
    result = []
    for name, digest in EXPECTED.items():
        path = source / (name + '-pilot.glb')
        if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise ValueError('Missing or modified V4 stock pilot: ' + str(path))
        out = target / (name + '.blend')
        if out.exists():
            raise FileExistsError('Refusing to overwrite ' + str(out))
        result.append((name, path, out))
    return result


def convert(name, path, out):
    import bpy
    if not bpy.app.background:
        raise RuntimeError('Run in a separate background Blender process, not your open project.')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if 'FINISHED' not in bpy.ops.import_scene.gltf(filepath=str(path)):
        raise RuntimeError('Import failed: ' + str(path))
    scene = bpy.context.scene
    meshes = [o for o in scene.objects if o.type == 'MESH']
    rigs = [o for o in scene.objects if o.type == 'ARMATURE']
    if not meshes or not rigs:
        raise RuntimeError('Expected meshes and armature')
    if not any(len(o.data.bones) >= 80 for o in rigs):
        raise RuntimeError('Stock rig bone count changed')
    if not bpy.data.actions:
        raise RuntimeError('No imported animation actions')
    root = bpy.data.collections.new('HigherSelf')
    scene.collection.children.link(root)
    for obj in list(scene.objects):
        if obj.type not in {'MESH', 'ARMATURE', 'EMPTY'}:
            continue
        if obj.name not in root.objects:
            root.objects.link(obj)
        for collection in list(obj.users_collection):
            if collection != root:
                collection.objects.unlink(obj)
    scene['lemuria_asset_id'] = name
    scene['lemuria_source_sha256'] = EXPECTED[name]
    scene['lemuria_source_license'] = 'Microsoft Rocketbox, MIT, copyright (c) 2020 Microsoft; converted source and V4 report in Playground repository'
    scene['lemuria_status'] = 'Editable stock foundation, not a personal likeness or fitted garment. Inspect imported actions and deformation before use.'
    scene.render.fps = 30
    bpy.ops.file.pack_all()
    if out.exists():
        raise FileExistsError(str(out))
    if 'FINISHED' not in bpy.ops.wm.save_as_mainfile(filepath=str(out)):
        raise RuntimeError('Save failed: ' + str(out))
    return {'id': name, 'blend': out.name, 'meshObjects': len(meshes),
            'rigs': [len(o.data.bones) for o in rigs],
            'actions': [a.name for a in bpy.data.actions],
            'status': 'Imported and saved; visual pose, clothing fit and re-export not certified'}


def main():
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--input-directory', required=True, type=Path)
    p.add_argument('--output-directory', required=True, type=Path)
    p.add_argument('--check-only', action='store_true')
    p.add_argument('--rights-confirmed', action='store_true')
    args = p.parse_args(argv)
    src, dest = args.input_directory.resolve(), args.output_directory.resolve()
    items = verify_inputs(src, dest)
    if args.check_only:
        print(json.dumps({'verified': [x[0] for x in items]}, indent=2))
        return
    if not args.rights_confirmed:
        p.error('Confirm approved stock asset rights with --rights-confirmed')
    dest.mkdir(parents=True, exist_ok=True)
    report = [convert(*item) for item in items]
    (dest / 'stock-blender-report.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    main()
