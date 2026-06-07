const fs = require('fs');
const path = require('path');

const directoryPath = path.join(__dirname, 'client', 'src', 'pages');

fs.readdir(directoryPath, (err, files) => {
  if (err) return console.log('Unable to scan directory: ' + err); 
  
  files.forEach((file) => {
    if (file.endsWith('.jsx')) {
      const filePath = path.join(directoryPath, file);
      let content = fs.readFileSync(filePath, 'utf8');
      
      // If the file already imports API_URL, skip
      if (content.includes('import { API_URL }')) return;

      // Add import statement at the top (after other imports)
      const importStatement = "import { API_URL } from '../config/api';\n";
      content = content.replace(/(import .*;\n)+/, match => match + importStatement);

      // Replace 'http://localhost:5000/api/something' with `${API_URL}/something`
      content = content.replace(/'http:\/\/localhost:5000\/api\/([^']+)'/g, '`${API_URL}/$1`');
      content = content.replace(/'http:\/\/localhost:5000\/api'/g, 'API_URL');
      
      // Replace `http://localhost:5000/api/something` with `${API_URL}/something`
      content = content.replace(/`http:\/\/localhost:5000\/api\/([^`]+)`/g, '`${API_URL}/$1`');

      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`Updated ${file}`);
    }
  });
});
