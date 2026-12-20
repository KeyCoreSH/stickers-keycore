"""Regenera o volume da pelúcia. A silhueta é descrita por curvas cúbicas.
O campo de espessura suaviza o miolo e dá menos espessura às pontas da chama.
O pacote já inclui a malha pronta. Não é preciso usar Python no navegador.
"""
from pathlib import Path
import base64
import numpy as np
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter
from scipy.sparse import diags, eye, kron
from scipy.sparse.linalg import spsolve
from skimage.draw import polygon
from skimage.measure import marching_cubes
import trimesh

outline = [
    (152,649), (150,613),(188,565),(233,510),
    (322,380),(353,288),(494,212),
    (608,149),(747,125),(853,126),
    (938,123),(935,99),(954,71),
    (967,47),(1013,94),(1005,147),
    (997,230),(901,239),(858,297),
    (817,350),(854,433),(874,393),
    (898,343),(949,292),(1002,303),
    (1051,313),(961,342),(989,417),
    (1022,498),(1093,557),(1094,641),
    (1096,686),(1060,745),(1004,826),
    (941,917),(906,1023),(812,1044),
    (725,1061),(495,1053),(421,1041),
    (320,1026),(277,902),(213,795),
    (167,718),(151,691),(152,649)]
t = np.linspace(0,1,60,endpoint=False)
curve = np.stack(((1-t)**3,3*t*(1-t)**2,3*t*t*(1-t),t**3),-1)
p = np.array(outline)
contour = np.concatenate([curve @ p[i:i+4] for i in range(0,len(p)-1,3)])
x,y = ((contour-[623,1143])/[493,-493]).T
N=284
scale=108
origin=np.array([N/2,20,N/2])
mask=np.zeros((N,N),dtype=bool)
mask[polygon(x*scale+origin[0],y*scale+origin[1])]=1
a=diags([-1.,2.,-1.],[-1,0,1],shape=(N,N))
L=(kron(eye(N),a)+kron(a,eye(N))).tocsr()
ii=np.flatnonzero(mask.reshape(-1))
F=np.zeros_like(mask,dtype=float)
F[mask]=spsolve(L[ii,:][:,ii],np.ones(len(ii)))
F=F/F.max()
# Arredondar a junção das pontas preservando o entalhe.
height=F*.723**2
height[~mask]= -edt(~mask)[~mask]*.007
height=gaussian_filter(height,1.35)
z=(np.arange(188)-94)/scale
volume=(height[:,:,None]-z[None,None,:]**2).astype('f')
v,f,_,_=marching_cubes(volume,0.,allow_degenerate=False)
v=(v-[*origin[:2],94])/scale
mesh=trimesh.Trimesh(vertices=v,faces=f)
mesh.fix_normals()
mesh=mesh.simplify_quadric_decimation(face_count=18000,aggression=5)
trimesh.smoothing.filter_taubin(mesh,lamb=.54,nu=.52,iterations=6)
mesh.fix_normals()
assert mesh.is_watertight and mesh.volume>0 and len(mesh.vertices)<65536
def encode(ar):
    return base64.b64encode(ar.tobytes()).decode('ascii')
data = (f'// Malha gerada por scripts/shape.py. Coordenadas int16 em unidades de 0,1 mm.\n'
        f'export const positions="{encode(np.rint(mesh.vertices*10000).astype("<i2"))}";\n'
        f'export const indices="{encode(mesh.faces.astype("<u2"))}";\n')
(Path(__file__).resolve().parents[1]/'src'/'shape.js').write_text(data)
print(len(mesh.vertices),len(mesh.faces),mesh.bounds,'volume',mesh.volume)
