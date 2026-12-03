import pathlib
import tempfile
import json
import struct
from prepare_higher_self import inspect_glb

base={'asset':{'version':'2.0'},'skins':[{}],'nodes':[{'skin':0,'mesh':0}], 'accessors':[{'count':42}], 'meshes':[{'primitives':[{'attributes':{'POSITION':0}}]}], 'animations':[{'name':'Idle'},{'name':'Walk'}]}
def blob(d):
    s=json.dumps(d).encode()
    s+=b' '*(-len(s)%4)
    return struct.pack('<IIIII',0x46546c67,2,20+len(s),len(s),0x4e4f534a)+s
with tempfile.TemporaryDirectory() as td:
    p=pathlib.Path(td)/'fixture.glb'
    p.write_bytes(blob(base))
    assert inspect_glb(p)['mesh_position_vertices']==42
    for label,data in [('external texture',blob({**base,'images':[{'uri':'https://example.com/a.png'}]})),('missing rig',blob({**base,'skins':[]})),('oversize geometry',blob({**base,'accessors':[{'count':250001}]})),('missing walk',blob({**base,'animations':[{'name':'Idle'}]})),('decoder requirement',blob({**base,'extensionsRequired':['KHR_draco_mesh_compression']})),('broken header',b'invalid')]:
        p.write_bytes(data)
        try:
            inspect_glb(p)
        except ValueError:
            print('PASS reject',label)
        else:
            raise AssertionError(label)
    print('PASS structural fixture + 6 rejection cases (not an actual rigged mesh)')
