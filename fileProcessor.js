const AdmZip = require('adm-zip');
const fs = require('fs').promises;
const path = require('path');

async function extractZip(zipPath, extractTo) {
  try {
    const zip = new AdmZip(zipPath);
    zip.extractAllTo(extractTo, true);
    return true;
  } catch (error) {
    throw new Error(`Failed to extract ZIP file: ${error.message}`);
  }
}

async function getProjectStructure(projectPath) {
  const structure = {
    files: [],
    directories: [],
    keyFiles: {
      packageJson: null,
      readme: null,
      gitignore: null
    }
  };

  async function scanDirectory(dir, relativePath = '') {
    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        const relPath = path.join(relativePath, entry.name);
        
        // Skip node_modules, .git, and other common ignore directories
        if (entry.name === 'node_modules' || entry.name === '.git' || 
            entry.name === 'dist' || entry.name === 'build' || 
            entry.name === '.next' || entry.name === 'coverage') {
          continue;
        }

        if (entry.isDirectory()) {
          structure.directories.push(relPath);
          await scanDirectory(fullPath, relPath);
        } else {
          structure.files.push(relPath);
          
          // Identify key files
          const lowerName = entry.name.toLowerCase();
          if (lowerName === 'package.json' && !structure.keyFiles.packageJson) {
            structure.keyFiles.packageJson = relPath;
          } else if (lowerName === 'readme.md' && !structure.keyFiles.readme) {
            structure.keyFiles.readme = relPath;
          } else if (lowerName === '.gitignore' && !structure.keyFiles.gitignore) {
            structure.keyFiles.gitignore = relPath;
          }
        }
      }
    } catch (error) {
      // Ignore permission errors
      if (error.code !== 'EACCES') {
        console.warn(`Error scanning directory ${dir}:`, error.message);
      }
    }
  }

  await scanDirectory(projectPath);
  return structure;
}

async function readKeyFiles(projectPath, structure) {
  const keyFilesContent = {};
  
  for (const [key, filePath] of Object.entries(structure.keyFiles)) {
    if (filePath) {
      try {
        const fullPath = path.join(projectPath, filePath);
        const content = await fs.readFile(fullPath, 'utf-8');
        keyFilesContent[key] = content;
      } catch (error) {
        console.warn(`Could not read ${filePath}:`, error.message);
      }
    }
  }
  
  return keyFilesContent;
}

function generateFileTree(structure, maxDepth = 3) {
  const tree = {};
  
  function addToTree(filePath, parts, depth = 0) {
    if (depth > maxDepth) return;
    
    const [current, ...rest] = parts;
    if (!current) return;
    
    if (!tree[current]) {
      tree[current] = rest.length > 0 ? {} : null;
    }
    
    if (rest.length > 0 && tree[current]) {
      addToTree(filePath, rest, depth + 1);
    }
  }
  
  // Process files - normalize path separators
  structure.files.forEach(file => {
    const normalizedPath = file.replace(/\\/g, '/');
    const parts = normalizedPath.split('/');
    addToTree(file, parts);
  });
  
  // Process directories - normalize path separators
  structure.directories.forEach(dir => {
    const normalizedPath = dir.replace(/\\/g, '/');
    const parts = normalizedPath.split('/');
    addToTree(dir, parts);
  });
  
  return tree;
}

async function buildProjectContext(projectPath) {
  const structure = await getProjectStructure(projectPath);
  const keyFiles = await readKeyFiles(projectPath, structure);
  const fileTree = generateFileTree(structure);
  
  let context = `Project Structure:\n`;
  context += `Total Files: ${structure.files.length}\n`;
  context += `Total Directories: ${structure.directories.length}\n\n`;
  
  if (structure.files.length > 0) {
    context += `Files:\n${structure.files.slice(0, 50).join('\n')}\n`;
    if (structure.files.length > 50) {
      context += `... and ${structure.files.length - 50} more files\n`;
    }
  }
  
  if (keyFiles.packageJson) {
    try {
      const pkg = JSON.parse(keyFiles.packageJson);
      context += `\nPackage.json:\n${JSON.stringify(pkg, null, 2)}\n`;
    } catch (e) {
      context += `\nPackage.json (raw):\n${keyFiles.packageJson}\n`;
    }
  }
  
  if (keyFiles.readme) {
    context += `\nREADME:\n${keyFiles.readme.substring(0, 1000)}${keyFiles.readme.length > 1000 ? '...' : ''}\n`;
  }
  
  return context;
}

async function cleanupFile(filePath) {
  try {
    await fs.unlink(filePath);
  } catch (error) {
    console.warn(`Failed to cleanup file ${filePath}:`, error.message);
  }
}

module.exports = {
  extractZip,
  getProjectStructure,
  buildProjectContext,
  cleanupFile
};

