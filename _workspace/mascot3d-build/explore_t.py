import numpy as np
from PIL import Image
from lib import *
S="C:/Users/LENOVO/AppData/Local/Temp/claude/s/388141701008/scratchpad/"
im=load("../../public/placeholders/p03-linh-vat-ngay.png"); rgb=im[...,:3]; a=im[...,3]
L=luma(rgb)
dark=(L<0.42)&(a>0.5)
# eye boxes
boxL=(135,105,215,180); boxR=(280,58,352,142)
vis=np.zeros((N,N,3),np.float32)
for box in (boxL,boxR):
    x0,y0,x1,y1=box
    sub=dark[y0:y1,x0:x1]
    vis[y0:y1,x0:x1,0]=sub
white=(L>0.9)&(a>0.5)
vis[...,1]=white
Image.fromarray((vis*255).astype(np.uint8)).resize((800,800),Image.NEAREST).save(S+"t-eye-explore.png")
# sample colors
for name,(x,y) in {"cheekL":(150,185),"skin above L":(175,100),"skin above R":(315,50),"skin below R":(320,150)}.items():
    print(name,(rgb[y,x]*255).astype(int))
