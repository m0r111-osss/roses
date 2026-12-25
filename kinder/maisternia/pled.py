import sys,time; sys.path.insert(0,'.')
from render import *
reset(); build(True); setup(12); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(TMP,'room.blend')); import json; json.dump(OUT, open(os.path.join(TMP,'out.json'),'w'))
