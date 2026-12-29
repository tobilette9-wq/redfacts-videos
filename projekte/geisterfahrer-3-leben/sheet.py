from PIL import Image
import glob,sys
f=sorted(glob.glob(sys.argv[1]+'/*.jpg'));n=int(sys.argv[2]) if len(sys.argv)>2 else 6
w=2000//n;h=w*16//9;r=(len(f)+n-1)//n;im=Image.new('RGB',(n*w,r*h))
for i,x in enumerate(f):im.paste(Image.open(x).resize((w,h),Image.LANCZOS),(i%n*w,i//n*h))
im.save('sheet.jpg',quality=90)
