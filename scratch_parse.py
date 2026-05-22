import sys
import os
import zipfile
import xml.etree.ElementTree as ET
import re

xlsx_path = "/Users/jiriosr/Projects/www/picara/LPS.xlsx"
links_out_path = "/Users/jiriosr/Projects/www/picara/links.txt"

if not os.path.exists(xlsx_path):
    print(f"Error: No se encuentra el archivo en {xlsx_path}")
    sys.exit(1)

try:
    with zipfile.ZipFile(xlsx_path) as z:
        # 1. Obtener strings compartidos
        strings = []
        if 'xl/sharedStrings.xml' in z.namelist():
            with z.open('xl/sharedStrings.xml') as f:
                root = ET.parse(f).getroot()
                # Buscar todas las etiquetas <t> dentro de <si>
                for si in root.findall('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}si'):
                    text_parts = []
                    for t in si.iter('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t'):
                        if t.text:
                            text_parts.append(t.text)
                    strings.append("".join(text_parts))

        # 2. Leer celdas de la hoja 1 (sheet1.xml)
        rows = {}
        with z.open('xl/worksheets/sheet1.xml') as f:
            root = ET.parse(f).getroot()
            sheet_data = root.find('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}sheetData')
            
            for row in sheet_data.findall('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}row'):
                r_index = int(row.attrib.get('r'))
                row_cells = []
                for cell in row.findall('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}c'):
                    cell_ref = cell.attrib.get('r')
                    val_el = cell.find('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}v')
                    val = ""
                    if val_el is not None and val_el.text:
                        val = val_el.text
                        if cell.attrib.get('t') == 's':
                            val = strings[int(val)]
                    row_cells.append((cell_ref, val))
                rows[r_index] = row_cells

    print(f"Leído exitosamente con {len(rows)} filas.")
    
    # Procesar capítulos
    parsed_chapters = []
    
    for r in sorted(rows.keys()):
        if r == 1:
            continue  # Saltar encabezado
        
        cells = rows[r]
        val_a = ""
        val_b = ""
        for cell_ref, val in cells:
            # Limpiar el nombre de la celda para quedarnos solo con la columna
            col_letter = "".join([c for c in cell_ref if c.isalpha()])
            if col_letter == 'A':
                val_a = val.strip()
            elif col_letter == 'B':
                val_b = val.strip()
        
        if val_a and val_b:
            # Extraer número del capítulo de val_a (por ejemplo "Cap 01.mp4" -> 1)
            num_match = re.search(r'(\d+)', val_a)
            if num_match:
                chap_num = int(num_match.group(1))
            else:
                chap_num = r  # Fallback a la fila si no hay número
            
            parsed_chapters.append({
                'num': chap_num,
                'name': val_a,
                'url': val_b
            })

    # Ordenar los capítulos por número para asegurar secuencia perfecta del 1 al 80
    parsed_chapters.sort(key=lambda x: x['num'])

    # Escribir links.txt
    with open(links_out_path, 'w', encoding='utf-8') as f:
        f.write("La pícara soñadora\n")
        for chap in parsed_chapters:
            f.write(f"Capitulo {chap['num']} {chap['url']}\n")

    print(f"Se ha generado exitosamente el archivo links.txt con {len(parsed_chapters)} capítulos ordenados.")

except Exception as e:
    print(f"Error al procesar el archivo Excel: {e}")
    sys.exit(1)
