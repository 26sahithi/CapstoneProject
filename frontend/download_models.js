import https from 'https';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const models = {
  "ironman.glb": "https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/Soldier.glb",
  "spiderman.glb": "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Fox/glTF-Binary/Fox.glb", 
  "cinderella.glb": "https://raw.githubusercontent.com/hmthanh/3d-human-model/main/TranThiNgocTham.glb",
  "harry.glb": "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/CesiumMan/glTF-Binary/CesiumMan.glb",
  "barbie.glb": "https://readyplayerme.github.io/visage/female.glb", 
  "superhero_girl.glb": "https://readyplayerme.github.io/visage/male.glb", 
  "kidsguide.glb": "https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/Xbot.glb",
  "anime_human.glb": "https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/Ybot.glb"
};

const dir = path.join(__dirname, 'public', 'models');
if (!fs.existsSync(dir)){
    fs.mkdirSync(dir, { recursive: true });
}

Object.entries(models).forEach(([filename, url]) => {
    const filePath = path.join(dir, filename);
    const download = (url, dest) => {
        https.get(url, (response) => {
            if (response.statusCode === 301 || response.statusCode === 302) {
                return download(response.headers.location, dest);
            }
            const file = fs.createWriteStream(dest);
            response.pipe(file);
            file.on('finish', () => {
                file.close();
                console.log(`Downloaded ${filename}`);
            });
        }).on('error', (err) => {
            console.error(`Error downloading ${filename}: ${err.message}`);
        });
    };
    download(url, filePath);
});
