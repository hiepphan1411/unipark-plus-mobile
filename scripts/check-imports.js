const fs = require('fs');
const path = require('path');

console.log('Checking all TypeScript files for potential Hermes incompatible imports...');

function getFiles(dir, files = []) {
  const fileList = fs.readdirSync(dir);
  for (const file of fileList) {
    const name = path.join(dir, file);
    if (fs.statSync(name).isDirectory()) {
      getFiles(name, files);
    } else if (name.endsWith('.ts') || name.endsWith('.tsx')) {
      files.push(name);
    }
  }
  return files;
}

const tsFiles = getFiles(path.join(__dirname, '..', 'src'));
console.log(`Found ${tsFiles.length} TS/TSX files.`);

tsFiles.forEach((filePath) => {
  const content = fs.readFileSync(filePath, 'utf8');
  if (content.includes("from 'lucide-react-native'") || content.includes('from "lucide-react-native"')) {
    console.log(`Lucide import in: ${path.relative(__dirname, filePath)}`);
  }
  if (content.includes("from 'zustand'") || content.includes('from "zustand"')) {
    console.log(`Zustand import in: ${path.relative(__dirname, filePath)}`);
  }
});
