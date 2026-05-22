const fs = require('fs');
const path = require('path');

const linksPath = path.join(__dirname, 'links.txt');
const outputPath = path.join(__dirname, 'data.js');

try {
  if (!fs.existsSync(linksPath)) {
    console.error('No se encontró el archivo links.txt');
    process.exit(1);
  }

  const content = fs.readFileSync(linksPath, 'utf-8');
  const lines = content.split(/\r?\n/);
  
  let seriesTitle = "La Pícara Soñadora";
  let firstLineProcessed = false;
  const chapters = [];
  let parsedCount = 0;

  // Degradados de color
  const gradientPresets = [
    { start: '#ff2d78', end: '#8b2eff' },
    { start: '#00f2fe', end: '#4facfe' },
    { start: '#f5c518', end: '#ff7b00' },
    { start: '#42e695', end: '#3bb2b8' },
    { start: '#f12711', end: '#f5af19' },
    { start: '#b92b27', end: '#1565c0' }
  ];

  // Sinopsis automáticas
  const synopses = [
    "Lupita vive en secreto dentro del gran almacén Snyders, cuidando de no ser descubierta por los guardias mientras sueña con terminar sus estudios.",
    "Alfredo, el joven heredero del almacén, comienza a trabajar incógnito como un empleado de piso más, cruzándose en el camino de la encantadora Lupita.",
    "Un divertido enredo amoroso comienza a tejerse cuando Alfredo intenta ganarse la confianza de Lupita sin revelar su verdadera fortuna de millonario.",
    "La complicidad entre Lupita y Alfredo crece de noche, compartiendo momentos mágicos en el almacén una vez que cierran las puertas al público.",
    "Los malentendidos abundan cuando los amigos del almacén intentan ayudar a Lupita en sus apuros económicos, creando graciosas confusiones.",
    "La misteriosa doble vida de Lupita está en constante peligro de ser expuesta mientras ella lucha por mantener sus ilusiones y su gran secreto.",
    "Alfredo planea una hermosa sorpresa para Lupita dentro de la tienda, desafiando las estrictas reglas de su adinerada familia.",
    "Las sospechas aumentan en la administración del almacén y Lupita debe desplegar todo su ingenio para esquivar a los investigadores."
  ];

  lines.forEach((line) => {
    const trimmedLine = line.trim();
    if (!trimmedLine || trimmedLine.startsWith('#')) {
      return;
    }

    // Detectar primera línea como título si no tiene URL
    if (!firstLineProcessed && !trimmedLine.includes('http') && !trimmedLine.includes('www.')) {
      seriesTitle = trimmedLine;
      firstLineProcessed = true;
      return;
    }

    if (!firstLineProcessed) {
      firstLineProcessed = true;
    }

    let videoUrl = "";
    let title = "";

    const httpIndex = trimmedLine.indexOf('http');
    if (httpIndex !== -1) {
      videoUrl = trimmedLine.substring(httpIndex).trim();
      const prefix = trimmedLine.substring(0, httpIndex).trim();
      
      parsedCount++;
      title = prefix || `Capítulo ${parsedCount}`;
      
      const synIndex = (parsedCount - 1) % synopses.length;
      const description = `Capítulo ${parsedCount}. ${synopses[synIndex]}`;
      const gradIndex = (parsedCount - 1) % gradientPresets.length;

      chapters.push({
        id: parsedCount,
        url: videoUrl,
        title: title,
        description: description,
        thumbnail: "portada.jpg",
        gradient: gradientPresets[gradIndex]
      });
    }
  });

  const outputContent = `// Generado automáticamente a partir de links.txt
window.seriesData = {
  title: ${JSON.stringify(seriesTitle)},
  chapters: ${JSON.stringify(chapters, null, 2)}
};
console.log('Datos de la serie cargados localmente de forma exitosa. Total capítulos:', window.seriesData.chapters.length);
`;

  fs.writeFileSync(outputPath, outputContent, 'utf-8');
  console.log(`Se ha generado con éxito el archivo data.js con ${chapters.length} capítulos!`);
} catch (err) {
  console.error('Error al procesar el archivo:', err);
}
