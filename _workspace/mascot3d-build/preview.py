import sys, json
import numpy as np
from PIL import Image
S="C:/Users/LENOVO/AppData/Local/Temp/claude/s/388141701008/scratchpad/"
def compose(layers, bg):
    out=np.zeros((400,400,3),np.float32); out[:]=np.array(bg)/255
    for l in sorted(layers,key=lambda l:l['order']):
        al=l['alpha'][...,None]; out=l['rgb']*al+out*(1-al)
    return (np.clip(out,0,1)*255).astype(np.uint8)
def sheet(layers,path,bg=(120,170,230),show=True):
    tiles=[Image.fromarray(compose(layers,bg)).resize((600,600),Image.LANCZOS)]
    for l in layers:
        t=Image.fromarray(compose([l],(60,60,60))).resize((200,200),Image.LANCZOS); tiles.append(t)
    cols=3
    rows=(len(tiles)-1+cols-1)//cols
    W=600+cols*200
    canvas=Image.new('RGB',(W,max(600,rows*200)),(30,30,30)); canvas.paste(tiles[0],(0,0))
    for i,t in enumerate(tiles[1:]): canvas.paste(t,(600+(i%cols)*200,(i//cols)*200))
    canvas.save(path)
