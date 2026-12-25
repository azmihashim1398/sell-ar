import fitz,sys
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from io import BytesIO
doc=fitz.open(sys.argv[1]);r=Path(sys.argv[2]);a=r/'assets'
# Labelled A/B/C installation photos & table from supplied latest brochure.
crop=doc[1].get_pixmap(matrix=fitz.Matrix(3.5,3.5),clip=fitz.Rect(5,449,365,618),alpha=False).tobytes('png')
(a/'design-reference.png').write_bytes(crop)
m=BytesIO();c=canvas.Canvas(m,pagesize=(640,480));c.setFillColor('#102d42');c.rect(0,0,640,480,fill=1,stroke=0)
c.setFillColor('#8de2d6');c.setFont('Helvetica-Bold',15);c.drawString(20,453,'SELL–AR / SOLAR PV LAB')
c.setFillColor('#ffffff');c.setFont('Helvetica-Bold',25);c.drawString(20,419,'THREE ARRAYS. ONE BUILDING.')
c.drawImage(ImageReader(BytesIO(crop)),20,124,600,280,preserveAspectRatio=True,anchor='c')
for i,(label,value,color) in enumerate([('A · CANOPY','167.6 kWp','#087b82'),('B · PRINTED','4.5 kWp','#a56a10'),('C · VERTICAL','8.9 kWp','#427bd4')]):
 x=20+i*202;c.setFillColor(color);c.roundRect(x,44,196,70,6,fill=1,stroke=0);c.setFillColor('white');c.setFont('Helvetica-Bold',11);c.drawString(x+10,95,label);c.setFont('Helvetica-Bold',20);c.drawString(x+10,64,value)
c.setFillColor('#ffffff');c.setFont('Helvetica-Bold',10);c.drawString(20,21,'181 kWp · TEMPORARY PRINTED IMAGE TARGET · UNIKL BMI')
c.showPage();c.save()
d=fitz.open(stream=m.getvalue(),filetype='pdf');d[0].get_pixmap(matrix=fitz.Matrix(2,2),alpha=False).save(a/'target.png')
c=canvas.Canvas(str(r/'target-print.pdf'),pagesize=(595.28,841.89));c.setFillColor('#102d42');c.setFont('Helvetica-Bold',20);c.drawString(35,789,'SELL-AR | Solar PV Laboratory')
c.setFont('Helvetica',11);c.drawString(35,765,'Print in colour on A4, without cropping.')
c.drawImage(str(a/'target.png'),35,308,525,393.75)
c.drawString(35,275,'Aim at the entire dark rectangle. Avoid glare and folds.')
c.drawString(35,257,'Open: https://azmihashim1398.github.io/sell-ar/pv-lab/ar.html')
c.drawString(35,239,'Temporary marker; the actual building surfaces are not tracking targets.')
c.setFont('Helvetica',9);c.drawString(35,207,'Source: UniKL supplied The 1st NET ZERO+ BUILDING_LATEST III, page 2.')
c.showPage();c.save()
