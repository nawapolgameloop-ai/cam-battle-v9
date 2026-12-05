"""Resize embedded textures only; preserve mesh, rig, animation and accessors.
Usage: python scripts/optimize-models.py /path/to/original-models (requires Pillow).
"""
import sys,json,struct,io,hashlib
from pathlib import Path
from PIL import Image
base=Path(__file__).resolve().parents[1]; source=Path(sys.argv[1]); dst=base/'public/models'; dst.mkdir(exist_ok=True)
manifest=[]
for key,name in [('ak','fps_ak-74m_animations.glb'),('m4','m4_-_fps_weapon_animations_pack_v.1.glb')]:
    src=source/name; data=src.read_bytes(); magic,version,length=struct.unpack_from('<4sII',data); assert magic==b'glTF' and version==2 and length==len(data)
    n,t=struct.unpack_from('<II',data,12); assert t==0x4e4f534a; j=json.loads(data[20:20+n]); p=20+n; size,t=struct.unpack_from('<II',data,p); assert t==0x004e4942; buf=data[p+8:p+8+size]
    replacements={}
    for im in j.get('images',[]):
        k=im['bufferView']; v=j['bufferViews'][k]; o=v.get('byteOffset',0); img=Image.open(io.BytesIO(buf[o:o+v['byteLength']]))
        if img.mode=='P': img=img.convert('RGBA' if 'transparency' in img.info else 'RGB')
        img.thumbnail((1024,1024),Image.Resampling.LANCZOS); out=io.BytesIO()
        if im['mimeType']=='image/jpeg': img.convert('RGB').save(out,format='JPEG',quality=87,optimize=True)
        else: img.save(out,format='PNG',compress_level=6)
        replacements[k]=out.getvalue()
    # Approximate the older spec/gloss material for modern GLTFLoader; preserve diffuse and normal textures.
    for m in j.get('materials',[]):
        ext=m.get('extensions',{}).pop('KHR_materials_pbrSpecularGlossiness',None)
        if ext:
            m['pbrMetallicRoughness']={'baseColorFactor':ext.get('diffuseFactor',[1,1,1,1]),'metallicFactor':0,'roughnessFactor':max(.2,1-ext.get('glossinessFactor',.5))}
            if 'diffuseTexture' in ext:m['pbrMetallicRoughness']['baseColorTexture']=ext['diffuseTexture']
        if not m.get('extensions'):m.pop('extensions',None)
    for prop in ('extensionsUsed','extensionsRequired'):
        if prop in j:j[prop]=[x for x in j[prop] if x!='KHR_materials_pbrSpecularGlossiness']
    binary=bytearray()
    for k,v in enumerate(j['bufferViews']):
        assert v.get('buffer',0)==0
        o=v.get('byteOffset',0); old=buf[o:o+v['byteLength']]; chunk=replacements.get(k,old)
        binary.extend(b'\0'*(-len(binary)%4));v['byteOffset']=len(binary);v['byteLength']=len(chunk);binary.extend(chunk)
    binary.extend(b'\0'*(-len(binary)%4));j['buffers'][0]['byteLength']=len(binary)
    js=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();js+=b' '*(-len(js)%4)
    out=struct.pack('<4sII',b'glTF',2,12+8+len(js)+8+len(binary))+struct.pack('<II',len(js),0x4e4f534a)+js+struct.pack('<II',len(binary),0x004e4942)+binary
    (dst/(key+'.glb')).write_bytes(out)
    manifest.append({'id':key,'label':'AK-74M' if key=='ak' else 'M4','url':f'/models/{key}.glb','bytes':len(out),'sha256':hashlib.sha256(out).hexdigest(),'originalBytes':len(data),'animations':[a.get('name') for a in j.get('animations',[])],'credit':j['asset'].get('extras',{})})
    print(key,len(data),len(out))
(base/'src/model-manifest.js').write_text('export const MODELS = '+json.dumps(manifest,ensure_ascii=False,indent=2)+';\n')
