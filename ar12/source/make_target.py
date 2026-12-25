import fitz,sys
from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from io import BytesIO
doc=fitz.open(sys.argv[1]);r=Path(sys.argv[2]);a=r/'assets'
def crop(rect,scale=3):
 return doc[1].get_pixmap(matrix=fitz.Matrix(scale,scale),clip=fitz.Rect(*rect),alpha=False).tobytes('png')
# Entire building photograph and lower capacity table, from submitted project brochure.
photo=crop((0,140,320,343),3.5)
(a/'facade-photo.png').write_bytes(photo)
(a/'design-reference.png').write_bytes(crop((5,449,366,618),3))
m=BytesIO();c=canvas.Canvas(m,pagesize=(600,455));c.setFillColor('#102d42');c.rect(0,0,600,455,fill=1,stroke=0)
c.setFillColor('#90e2d3');c.setFont('Helvetica-Bold',15);c.drawString(19,430,'SELL–AR / AR12')
c.setFillColor('#ffffff');c.setFont('Helvetica-Bold',24);c.drawString(19,398,'SEMI-TRANSPARENT VERTICAL BIPV')
c.drawImage(ImageReader(BytesIO(photo)),19,65,562,313,preserveAspectRatio=True,anchor='c')
c.setFillColor('#e5f4f0');c.rect(19,15,562,42,fill=1,stroke=0)
c.setFillColor('#102d42');c.setFont('Helvetica-Bold',15);c.drawString(28,36,'8.9 kWp  |  24 modules  |  14% VLT')
c.setFont('Helvetica',9);c.drawString(28,23,'TEMPORARY IMAGE TARGET • UNIKL BMI • PROJECT BROCHURE PHOTO')
c.showPage();c.save()
pdf=fitz.open(stream=m.getvalue(),filetype='pdf');pdf[0].get_pixmap(matrix=fitz.Matrix(2,2),alpha=False).save(a/'target.png')
c=canvas.Canvas(str(r/'target-print.pdf'),pagesize=(595.28,841.89));c.setFillColor('#102d42');c.setFont('Helvetica-Bold',20);c.drawString(35,790,'SELL-AR | AR12 Tracking Target')
c.setFont('Helvetica',11);c.drawString(35,765,'Vertical BIPV · Print in colour on A4, without cropping.')
c.drawImage(str(a/'target.png'),35,300,525,398.125)
c.setFont('Helvetica',11);c.drawString(35,270,'Aim at the entire dark rectangle, avoiding glare and folds.')
c.drawString(35,252,'Open: https://azmihashim1398.github.io/sell-ar/ar12/ar.html')
c.drawString(35,234,'Temporary marker — not a marker for the actual installed glass.')
c.setFont('Helvetica',9);c.drawString(35,204,'Source: The 1st NET ZERO+ BUILDING_LATEST III, page 2 (UniKL supplied).')
c.showPage();c.save()
