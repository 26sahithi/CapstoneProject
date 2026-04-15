import React, { useRef, useEffect, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations } from '@react-three/drei';
import * as THREE from 'three';
import useStore from '../store/useStore';

export function Avatar({ isSpeaking, animationState }) {
  const { character } = useStore();
  const { emotionState } = useStore();
  const avatarRef = useRef();
  
  // Character URL Mapping
  const characterModels = {
    ironman: "/models/ironman.glb",
    spiderman: "/models/spiderman.glb",
    maira: "/models/maira.glb",
    harry: "/models/harry.glb",
    barbie: "/models/barbie.glb",
    superheroGirl: "/models/superhero_girl.glb",
    kidsguide: "/models/kidsguide.glb",
    animeHuman: "/models/anime_human.glb",
    leo: "/models/leo.glb",
    grumpy: "/models/grumpy.glb",
    alex: "/models/alex.glb"
  };

  const modelUrl = characterModels[character] || characterModels['ironman'];
  const { scene, animations } = useGLTF(modelUrl);
  const { actions, names } = useAnimations(animations, avatarRef);

  useEffect(() => {
    // PLAY FIRST ANIMATION IF EXISTS
    if (names && names.length > 0 && actions[names[0]]) {
      const action = actions[names[0]];
      action.reset().fadeIn(0.5).play();
      action.setLoop(THREE.LoopRepeat, Infinity);
      return () => {
        if (action) action.fadeOut(0.5);
      };
    }
  }, [names, actions, character]);
  
  const [morphTargets, setMorphTargets] = useState({});
  const [bones, setBones] = useState({});
  const [jawBone, setJawBone] = useState(null);

  useEffect(() => {
    const targets = {};
    const avatarBones = {};
    let foundJaw = null;
    
    scene.traverse((child) => {
      // Realism Enhancements
      if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;

          if (child.material) {
              const name = child.name.toLowerCase();
              const matName = (child.material.name || '').toLowerCase();
              
              // Enable interaction with Environment Map HDRI
              child.material.envMapIntensity = 1.5;
              
              // Eyes (glossy, highly reflective, slight transparency for cornea effect)
              if (name.includes('eye') || matName.includes('eye') || matName.includes('cornea') || matName.includes('pupil')) {
                  child.material.roughness = 0.02; // Wet glossy look
                  child.material.metalness = 0.3;  // High reflection
                  child.material.transparent = true; 
                  child.material.opacity = 0.95;   // Cornea depth
                  if (child.material.clearcoat !== undefined) {
                      child.material.clearcoat = 1.0;
                      child.material.clearcoatRoughness = 0.05;
                  }
              }
              // Lips (natural shading, subtle specular)
              else if (name.includes('lip') || matName.includes('lip') || name.includes('mouth')) {
                  child.material.roughness = 0.35; 
                  child.material.metalness = 0.1;
              }
              // Skin (subsurface approximation, emphasize normal maps for pores)
              else if (name.includes('skin') || name.includes('face') || name.includes('body') || name.includes('head') || matName.includes('skin')) {
                  if (!child.material.roughnessMap) child.material.roughness = 0.55;
                  child.material.metalness = 0.0;
                  // Boost depth detailing for realism (pores, anomalies)
                  if (child.material.normalMap) {
                      child.material.normalScale.set(1.5, 1.5);
                  }
              }
              // Hair (matte, anisotropic texture)
              else if (name.includes('hair') || matName.includes('hair')) {
                  child.material.roughness = 0.7;
                  child.material.metalness = 0.1;
              }



              child.material.needsUpdate = true;
          }

        if (child.morphTargetDictionary) {
          Object.keys(child.morphTargetDictionary).forEach(key => {
              targets[key] = {
                  mesh: child,
                  index: child.morphTargetDictionary[key]
              };
          });
        }
      }
      
      // Collect Bones for procedural animation (Head, Spine, Neck, Arms, Jaw)
      if (child.isBone) {
          const nameLower = child.name.toLowerCase();
          
          if (nameLower.includes('spine')) { avatarBones.Spine = avatarBones.Spine || child; }
          if (nameLower.includes('head')) { avatarBones.Head = avatarBones.Head || child; }
          if (nameLower.includes('neck')) { avatarBones.Neck = avatarBones.Neck || child; }
          if (nameLower.includes('jaw') || nameLower.includes('mouth')) { 
              foundJaw = foundJaw || child;
          }
      }
    });
    
    setMorphTargets(targets);
    setBones(avatarBones);
    setJawBone(foundJaw);
  }, [scene, character]);

  // Model Validation Engine
  useEffect(() => {
    let missingMaterials = 0;
    scene.traverse((child) => {
        if (child.isMesh && !child.material) missingMaterials++;
    });

    if (missingMaterials > 0) {
        console.warn(`[Model Validation] Warning: ${missingMaterials} meshes are missing PBR materials.`);
    }
    if (!bones.Head && !jawBone) {
        console.warn(`[Model Validation] Warning: Missing critical Head/Jaw rig constraints for character. Lipsync degraded.`);
    } else {
        console.log(`[Model Validation] SUCCESS: Character rig and materials passed checks.`);
    }
  }, [scene, bones, jawBone]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();

    // 1. Procedural Skeletal Animations (Idle, Listening, Speaking)
    if (bones.Spine) {
        // Idle breathing on Spine config
        bones.Spine.rotation.x = Math.sin(t * 1.5) * 0.02;
    }
    
    if (bones.Head || bones.Neck) {
        const headNode = bones.Head || bones.Neck;
        if (animationState === 'Speaking') {
            // Sway head back and forth gently, nod occasionally
            headNode.rotation.y = THREE.MathUtils.lerp(headNode.rotation.y, Math.sin(t * 2) * 0.1, 0.1);
            headNode.rotation.x = THREE.MathUtils.lerp(headNode.rotation.x, Math.sin(t * 3) * 0.05, 0.1);
        } else if (animationState === 'Listening') {
            // Tilt head slightly
            headNode.rotation.z = THREE.MathUtils.lerp(headNode.rotation.z, 0.05, 0.05);
            headNode.rotation.y = THREE.MathUtils.lerp(headNode.rotation.y, 0, 0.05);
        } else {
            // Idle lookup
            headNode.rotation.y = THREE.MathUtils.lerp(headNode.rotation.y, Math.sin(t * 0.5) * 0.05, 0.05);
            headNode.rotation.x = THREE.MathUtils.lerp(headNode.rotation.x, 0, 0.05);
            headNode.rotation.z = THREE.MathUtils.lerp(headNode.rotation.z, 0, 0.05);
        }
    }

    // 2. Eye Blinking (Auto-blink sequence)
    const blinkCycle = Math.sin(t * 3); // random offset function essentially
    const isBlinking = (Math.random() > 0.98 && Math.random() > 0.5); 
    // smooth blink
    const blinkTargetValue = isBlinking ? 1 : 0;
    
    const setMorph = (key, target, speed = 0.15) => {
        if (morphTargets[key]) {
            const current = morphTargets[key].mesh.morphTargetInfluences[morphTargets[key].index];
            morphTargets[key].mesh.morphTargetInfluences[morphTargets[key].index] = THREE.MathUtils.lerp(current, target, speed);
        }
    };

    setMorph('eyeBlinkLeft', blinkTargetValue, 0.3);
    setMorph('eyeBlinkRight', blinkTargetValue, 0.3);

    // 3. Lip Sync (Visemes) & Jaw Animation (Option 1 & Option 2 mix)
    // While TTS is playing, animate mouth (open/close loop)
    if (isSpeaking) {
        // Fast pulse based on clock for lip sync talking animation
        const pulse = Math.abs(Math.sin(t * 18)); // Rhythm representing syllables
        const mouthOpen = (Math.sin(t * 18) + 1) / 2; // Range 0 to 1

        // Jaw Bone Animation (Option 1 - Simple & required)
        if (jawBone) {
            jawBone.rotation.x = THREE.MathUtils.lerp(jawBone.rotation.x, mouthOpen * 0.1, 0.4);
        } else if (bones.Head) {
            // Backup talking animation (head bobbing) if jaw is missing
            bones.Head.rotation.x = THREE.MathUtils.lerp(bones.Head.rotation.x, Math.sin(t * 10) * 0.05, 0.2);
        }

        // Viseme-based lip sync (Option 2)
        setMorph('viseme_O', pulse > 0.5 ? pulse : 0, 0.4);
        setMorph('viseme_aa', pulse < 0.5 ? 1 - pulse : 0, 0.4);
        setMorph('mouthOpen', mouthOpen, 0.4);
    } else {
        // Return to idle
        if (jawBone) {
            jawBone.rotation.x = THREE.MathUtils.lerp(jawBone.rotation.x, 0, 0.3);
        }
        setMorph('viseme_O', 0, 0.2);
        setMorph('viseme_aa', 0, 0.2);
        setMorph('mouthOpen', 0, 0.2);
    }

    // 4. Facial Expressions (Emotions)
    // Neutral fallback
    let smile = 0, sad = 0, angry = 0;
    
    if (emotionState === 'Happy' || emotionState === 'Friendly' || emotionState === 'Funny') {
        smile = 0.8;
    } else if (emotionState === 'Sad') {
        sad = 0.8;
    } else if (emotionState === 'Angry' || emotionState === 'Grumpy') {
        angry = 0.8;
    } else if (emotionState === 'Thinking') {
        angry = 0.3; // furrow brows
    }

    setMorph('mouthSmile', smile);
    setMorph('mouthSad', sad);
    setMorph('browDownLeft', angry);
    setMorph('browDownRight', angry);
    setMorph('browInnerUp', sad);
  });

  // Specific configs per character to handle different sizes and default orientations from 3D artists
  const characterConfigs = {
      ironman: { rotation: [0, Math.PI, 0], scale: 1.2, position: [0, -1.5, 0] },
      spiderman: { rotation: [0, Math.PI, 0], scale: 1.2, position: [0, -1.5, 0] },
      maira: { rotation: [0, 0, 0], scale: 4.5, position: [0, -2.0, 0] }, // Adjusted upwards to center properly on screen
      harry: { rotation: [0, Math.PI, 0], scale: 1.2, position: [0, -1.5, 0] },
      barbie: { rotation: [0, Math.PI, 0], scale: 1.2, position: [0, -1.5, 0] },
      superheroGirl: { rotation: [0, Math.PI, 0], scale: 1.2, position: [0, -1.5, 0] },
      kidsguide: { rotation: [0, Math.PI, 0], scale: 1.2, position: [0, -1.5, 0] },
      animeHuman: { rotation: [0, Math.PI, 0], scale: 1.2, position: [0, -1.5, 0] },
      leo: { rotation: [0, 0, 0], scale: 0.7, position: [0, 1.2, 0] },
      grumpy: { rotation: [0, 0, 0], scale: 1.6, position: [0, 0.2, 0] },
      alex: { rotation: [0, 0, 0], scale: 1.0, position: [0, 0.2, 0] }
  };

  const config = characterConfigs[character] || { rotation: [0, 0, 0], scale: 1.2, position: [0, -1.5, 0] };

  return (
      <group ref={avatarRef} position={config.position} scale={config.scale} rotation={config.rotation} dispose={null}>
         <primitive object={scene} />
      </group>
  );
}

useGLTF.preload('https://raw.githubusercontent.com/hmthanh/3d-human-model/main/TranThiNgocTham.glb');
