#!/usr/bin/env python3
"""Prepare the selected CC0 glTF pieces and shared color atlas for kingdom-bake.cjs.

Use the archive links recorded in space-world-assets/ASSETS.md. This tool works
from local ZIPs and does not download or ship the original packs.
"""
import argparse
from base64 import b64decode
import io
import json
from pathlib import Path, PurePosixPath
import zipfile

import numpy as np
from PIL import Image, ImageDraw


QUATERNIUS = {
    'wagon': ('Medieval Village MegaKit', 'Prop_Wagon'),
    'crossFence': ('Medieval Village MegaKit', 'Prop_WoodenFence_Single'),
    'oak': ('Ultimate Stylized Nature', 'MapleTree_4'),
    'birch': ('Ultimate Stylized Nature', 'BirchTree_4'),
    'pine': ('Stylized Nature MegaKit', 'Pine_2'),
    'flower': ('Stylized Nature MegaKit', 'Flower_3_Group'),
    'fern': ('Stylized Nature MegaKit', 'Fern_1'),
    'rock': ('Stylized Nature MegaKit', 'Rock_Medium_2'),
    'grass': ('Stylized Nature MegaKit', 'Grass_Wispy_Short'),
    'shelf': ('Fantasy Props MegaKit', 'Bookcase_2'),
    'books': ('Fantasy Props MegaKit', 'BookGroup_Medium_2'),
    'chair': ('Fantasy Props MegaKit', 'Chair_1'),
    'barrel': ('Fantasy Props MegaKit', 'Barrel_Apples'),
    'workbench': ('Fantasy Props MegaKit', 'Workbench_Drawers'),
    'jar': ('Fantasy Props MegaKit', 'Vase_2'),
    'lantern': ('Fantasy Props MegaKit', 'Lantern_Wall'),
    'stall': ('Fantasy Props MegaKit', 'Stall_Empty'),
    'stool': ('Fantasy Props MegaKit', 'Stool'),
    'banner': ('Fantasy Props MegaKit', 'Banner_1'),
    'candles': ('Fantasy Props MegaKit', 'CandleStick_Triple'),
    'chandelier': ('Fantasy Props MegaKit', 'Chandelier'),
}
KAYKIT = {'windmill': 'building_windmill_blue', 'mill': 'building_watermill_blue',
          'townhouse': 'building_home_A_blue',
          'cottage': 'building_home_B_blue', 'towerHouse': 'building_church_blue'}
KENNEY = {'fountain': 'fountain-round'}
VILLAGE = {
    'timberHome': ('half-timbered-townhouse', None),
    'timberInn': ('half-timbered-tavern', None),
    'storyCottage': ('thatched-storybook-cottage', lambda name: name != 'Ground'),
    'castleGate': ('castle-gatehouse', None),
    'forgeExterior': ('blacksmith-workshop', lambda name: name.startswith('Workshop_')),
    'studyExterior': ('half-timbered-townhouse', lambda name: not name.startswith('Cat')),
}


class Atlas:
    size = 1024
    tile = 128
    apron = 5

    def __init__(self):
        self.canvas = Image.new('RGBA', (self.size, self.size), (255, 255, 255, 255))
        self.tiles = {}
        self.put('plain', Image.new('RGBA', (118, 118), 'white'))

    def put(self, name, image):
        if name in self.tiles:
            return self.tiles[name]
        index = len(self.tiles)
        if index >= (self.size // self.tile) ** 2:
            raise ValueError('The kingdom atlas needs more tiles')
        x = (index % (self.size // self.tile))*self.tile
        y = (index // (self.size // self.tile))*self.tile
        inner = self.tile-2*self.apron
        if 'RoundTiles_BaseColor' in name:
            rgba=np.array(image.convert('RGBA'))
            luminance=rgba[:,:,:3]@np.array([.2126,.7152,.0722])
            rgba[:,:,:3]=np.clip(183+luminance[:,:,None]*.34,0,255).astype('uint8')
            image=Image.fromarray(rgba)
        rgba = np.asarray(image.convert('RGBA').resize((inner, inner), Image.Resampling.LANCZOS))
        self.canvas.paste(Image.fromarray(np.pad(rgba, ((self.apron,self.apron), (self.apron,self.apron), (0,0)), mode='edge')), (x,y))
        self.tiles[name] = [(x+self.apron+.5)/self.size, (y+self.apron+.5)/self.size, (inner-1)/self.size]
        return self.tiles[name]


def painted_tiles(atlas):
    rng = np.random.default_rng(46)
    size = 118
    y,x = np.mgrid[0:size,0:size]
    broad = 6*np.sin(x*.104+y*.06)+4*np.sin(x*.24-y*.138)
    for style,baseline in [('plaster',248),('stone',244),('roof',239),('wood',241),('road',227),('grass',245),('cloth',244)]:
        grain = rng.normal(0,1.65,(size,size))
        values = np.clip(baseline + broad*.57 + grain,162,255).astype('uint8')
        image = Image.fromarray(values).convert('RGBA')
        draw = ImageDraw.Draw(image)
        if style=='stone':
            for row in range(4):
                pos = row*29
                for col in range(-1,4):
                    left=col*47+(row%2)*24
                    value=int(rng.integers(229,255))
                    draw.rounded_rectangle((left+1,pos+1,left+45,pos+27),radius=4,fill=(value,value,value),outline=(214,214,221))
                    draw.line((left+5,pos+3,left+41,pos+3),fill=(253,253,253),width=1)
        elif style=='roof':
            for row in range(5):
                pos=row*24
                for col in range(-1,5):
                    left=col*31+(row%2)*15
                    value=int(rng.integers(220,255))
                    draw.rounded_rectangle((left,pos-1,left+29,pos+22),radius=5,fill=(value,value,value),outline=(191,193,211))
                    draw.line((left+3,pos+16,left+24,pos+16),fill=(min(value+12,255),)*3,width=1)
        elif style=='wood':
            for i in range(46):
                a,b=rng.uniform(-20,size,2)
                extent=rng.uniform(6,72)
                v=int(rng.integers(215,246))
                draw.arc((a,b,a+extent,b+9),7,159,fill=(v,v,v))
        elif style=='road':
            image=Image.new('RGBA',(size,size),(195,198,208,255)); draw=ImageDraw.Draw(image)
            for row in range(5):
                for col in range(-1,5):
                    a=col*29+(row%2)*15+int(rng.integers(-2,2)); b=row*24
                    c=int(rng.integers(218,252)); draw.rounded_rectangle((a+1,b+1,a+28,b+23),6,fill=(c,c,min(255,c+2)))
                    draw.line((a+7,b+3,a+21,b+3),fill=(min(255,c+19),)*3,width=1)
        elif style=='grass':
            for i in range(73):
                a,b=rng.integers(0,size,2)
                c=int(rng.integers(221,254));draw.line((a,b,a-2,b-5),fill=(c,c,c))
        elif style=='cloth':
            for i in range(6,size,23):
                for j in range(6,size,23): draw.polygon([(i-3,j),(i,j-3),(i+3,j),(i,j+3)],fill=(230,225,227))
        atlas.put('paint:'+style,image)


def quaternion(q):
    x,y,z,w=q
    return np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w],
                    [2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w],
                    [2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y]])


class Model:
    def __init__(self, archive, filename):
        self.archive=archive
        self.filename=filename
        self.folder=PurePosixPath(filename).parent
        data=archive.read(filename)
        if filename.endswith('.glb'):
            end=20+int.from_bytes(data[12:16],'little')
            self.doc=json.loads(data[20:end]); self.binary=[data[end+8:]]
        else:
            self.doc=json.loads(data)
            self.binary=[self.external(b['uri']) for b in self.doc['buffers']]

    def external(self, uri):
        if uri.startswith('data:'): return b64decode(uri.split(',',1)[1])
        from urllib.parse import unquote
        import posixpath
        return self.archive.read(posixpath.normpath(str(self.folder/unquote(uri))))

    def view(self, i):
        v=self.doc['bufferViews'][i]
        off=v.get('byteOffset',0)
        return self.binary[v['buffer']][off:off+v['byteLength']],v.get('byteStride')

    def read(self, i):
        a=self.doc['accessors'][i]
        dtype=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']])
        width={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        payload,stride=self.view(a['bufferView'])
        out=np.ndarray((a['count'],width),dtype,buffer=payload,offset=a.get('byteOffset',0),strides=(stride or width*dtype.itemsize,dtype.itemsize))
        if a.get('normalized'):
            out=np.maximum(-1,out.astype(float)/np.iinfo(dtype).max)
        return out

    def nodes(self):
        top=self.doc['scenes'][self.doc.get('scene',0)]['nodes']
        def visit(i,parent):
            n=self.doc['nodes'][i]
            if 'matrix' in n: matrix=np.asarray(n['matrix']).reshape((4,4)).T
            else:
                matrix=np.eye(4)
                matrix[:3,:3]=quaternion(n.get('rotation',[0,0,0,1]))*n.get('scale',[1,1,1])
                matrix[:3,3]=n.get('translation',[0,0,0])
            world=parent@matrix
            yield (i,n,world)
            for child in n.get('children',[]): yield from visit(child,world)
        for i in top: yield from visit(i,np.eye(4))

    def image(self,i):
        desc=self.doc['images'][self.doc['textures'][i]['source']]
        payload=self.external(desc['uri']) if 'uri' in desc else self.view(desc['bufferView'])[0]
        return Image.open(io.BytesIO(payload)).convert('RGBA')

    def collect(self, atlas, include=None, turn=False):
        parts=[]
        for _,node,world in self.nodes():
            if 'mesh' not in node or include and not include(node.get('name','')): continue
            for p in self.doc['meshes'][node['mesh']]['primitives']:
                a=p['attributes']
                pos=self.read(a['POSITION'])@world[:3,:3].T+world[:3,3]
                normal=self.read(a['NORMAL'])@np.linalg.inv(world[:3,:3])
                normal/=np.maximum(1e-5,np.linalg.norm(normal,axis=1)[:,None])
                if turn:
                    pos=pos[:,[2,1,0]]*[-1,1,1]
                    normal=normal[:,[2,1,0]]*[-1,1,1]
                mat=self.doc['materials'][p.get('material',0)]
                paint=mat.get('pbrMetallicRoughness',{})
                texture=paint.get('baseColorTexture'); ink=paint.get('baseColorFactor',[1,1,1,1])[:3]
                ink=np.where(np.asarray(ink)<=.00313,12.92*np.asarray(ink),1.055*np.power(ink,1/2.4)-.055)
                if texture and 'TEXCOORD_0' in a:
                    tex=texture['index']
                    image=self.doc['images'][self.doc['textures'][tex]['source']]
                    label=str(self.folder)+'/'+image.get('uri',self.filename+str(tex))
                    if label not in atlas.tiles: atlas.put(label,self.image(tex))
                    section=atlas.tiles[label]
                    uv=np.clip(self.read(a['TEXCOORD_0']),0,1)*section[2]+section[:2]
                else: uv=np.broadcast_to(np.array(atlas.tiles['plain'][:2])+.015,(len(pos),2))
                rgb=np.broadcast_to(ink,(len(pos),3)).copy()
                if 'COLOR_0' in a and not texture: rgb*=self.read(a['COLOR_0'])[:,:3]
                indices=self.read(p['indices']).flatten()
                parts.append({'name':mat.get('name',''), 'node':node.get('name',''),
                              'cutout':mat.get('alphaMode')=='MASK' or (mat.get('alphaMode')=='BLEND' and 'Leaves' in mat.get('name','')),
                              'vertices':np.column_stack((pos,normal,rgb,uv)).round(5).flatten().tolist(),
                              'indices':indices.tolist()})
        coords=np.concatenate([np.asarray(p['vertices']).reshape(-1,11)[:,:3] for p in parts])
        return {'min':coords.min(axis=0).tolist(),'max':coords.max(axis=0).tolist(),'parts':parts}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sources',type=Path,help='Folder containing quater-use.zip, kaykit.zip, kenney.zip')
    parser.add_argument('output',type=Path)
    args=parser.parse_args()
    atlas=Atlas();painted_tiles(atlas)
    models={}
    for source,selections in [('quater-use',QUATERNIUS),('kaykit',KAYKIT),('kenney',KENNEY)]:
        with zipfile.ZipFile(args.sources/(source+'.zip')) as archive:
            files=archive.namelist()
            for name,model in selections.items():
                folder,file=model if isinstance(model,tuple) else ('',model)
                candidates=[n for n in files if n.endswith('/'+file+('.glb' if source=='kenney' else '.gltf')) and (not folder or n.split('/')[1].startswith(folder))]
                if not candidates:
                    print(f'Skipped {name}: no matching model');continue
                models[name]=Model(archive,candidates[0]).collect(atlas)
    village=args.sources/'medieval-village'
    class Folder:
        def read(self,name): return (village/name).read_bytes()
    for key,(filename,include) in VILLAGE.items():
        models[key]=Model(Folder(),filename+'.glb').collect(atlas,include,key=='forgeExterior')
    args.output.mkdir(parents=True,exist_ok=True)
    atlas.canvas.save(args.output/'atlas.webp',quality=88,method=5,exact=True)
    (args.output/'kit.json').write_text(json.dumps({'atlas':atlas.tiles,'models':models},separators=(',',':')))


if __name__=='__main__': main()
