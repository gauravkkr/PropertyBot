import fs from 'fs';
import path from 'path';
import csv from 'csv-parser';

const dataDir = path.join(process.cwd(), 'data'); // ✅ fixed path

const files = {
  project: path.join(dataDir, 'project.csv'),
  address: path.join(dataDir, 'ProjectAddress.csv'),
  config: path.join(dataDir, 'ProjectConfiguration.csv'),
  variant: path.join(dataDir, 'ProjectConfigurationVariant.csv'),
};

// Helper to read CSV into array
function readCSV(filePath) {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', (err) => reject(err));
  });
}

export async function loadProjectData() {
  const [projects, addresses, configs, variants] = await Promise.all([
    readCSV(files.project),
    readCSV(files.address),
    readCSV(files.config),
    readCSV(files.variant),
  ]);

  return { projects, addresses, configs, variants };
}
