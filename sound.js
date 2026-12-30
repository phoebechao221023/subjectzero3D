'use strict';

function createGameSound() {
  let context, mix, voiceGain, musicGain, muted=false;
  let voiceVolume=1, musicVolume=.15;
  const buffers=new Map();

  function unlock(){
    if(!context){
      const Context=window.AudioContext||window.webkitAudioContext;
      if(!Context)return;
      try {
        context=new Context();
        mix=context.createGain();
        mix.gain.value=muted?0:.8;
        voiceGain=context.createGain();
        voiceGain.gain.value=voiceVolume;
        voiceGain.connect(mix);
        const limiter=context.createDynamicsCompressor();
        limiter.threshold.value=-13;
        limiter.ratio.value=4;
        mix.connect(limiter).connect(context.destination);
      } catch{context=null;return;}
    }
    if(context.state!=='running')context.resume().catch(()=>{});
  }
  let music;
  function startMusic(){
    if(music||typeof Audio!=='function')return;
    music=new Audio('background.mp3');
    music.loop=true;
    if(context&&mix){
      musicGain=context.createGain();
      musicGain.gain.value=musicVolume;
      context.createMediaElementSource(music).connect(musicGain).connect(mix);
    }else{
      music.volume=musicVolume;
      music.muted=muted;
    }
    music.play().catch(()=>{});
  }
  function sample(name){
    if(buffers.has(name))return buffers.get(name);
    const duration={step:.23,click:.14,pickup:.34,radio:.32,scuttle:.59,drag:.78,shutter:.92,shot:.28,empty:.095,reload:.31,hit:.32, rasp:1.18, strain:1.5}[name];
    const rate=context.sampleRate;
    const buffer=context.createBuffer(1,Math.ceil(rate*duration),rate);
    const data=buffer.getChannelData(0);
    let seed=13854+name.charCodeAt(0)*109,smooth=0,previous=0;
    for(let i=0;i<data.length;i++){
      const t=i/rate;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const noise=seed/2147483648-1;
      smooth+=.095*(noise-smooth);
      const bright=(noise-previous)*.5;
      previous=noise;
      let value=0;
      switch(name){
        case 'step':
          value=(smooth*.77+Math.sin(2*Math.PI*(61*t-77*t*t))*.31)*Math.exp(-t*32)
            +bright*.17*Math.exp(-Math.abs(t-.075)*67);
          break;
        case 'click':
          value=(bright*.39+Math.sin(t*1760)*.19)*Math.exp(-t*60);
          break;
        case 'pickup':
          value=(smooth*.26+Math.sin(t*2450)*.14+Math.sin(t*3080)*.06)*Math.exp(-t*14)
            +bright*.12*Math.exp(-t*36);
          break;
        case 'radio':
          value=(bright*.32+smooth*.32)*Math.exp(-t*10)*(.56+.44*Math.sin(t*230))
            +Math.sin(t*4600)*.076*Math.exp(-t*19);
          break;
        case 'scuttle': {
          const teeth=Math.pow(Math.max(0,Math.sin(t*2*Math.PI*(23+t*12))),4);
          value=(bright*.62+smooth*.46)*teeth*Math.exp(-t*3.4)
            +Math.sin(2*Math.PI*(305*t-123*t*t))*.068*Math.sin(t*130)*Math.exp(-t*4.2);
          break;
        }
        case 'drag':
          value=(smooth*.52+bright*.48)*(.52+.48*Math.sin(t*171)**4)*(1-t/duration)
            +Math.sin(2*Math.PI*(87*t-15*t*t))*.10*Math.exp(-t*2.8);
          break;
        case 'shot':
          value=(bright*.82+smooth*.68+Math.sin(t*511)*.22)*Math.exp(-t*30);
          break;
        case 'empty':
          value=(bright*.4+Math.sin(t*2870)*.15)*Math.exp(-t*80);
          break;
        case 'reload':
          value=(bright*.42+Math.sin(t*1160)*.18)*(Math.exp(-t*65)+Math.exp(-Math.abs(t-.20)*68));
          break;
        case 'hit':
          value=(smooth*.57+Math.sin(t*284)*.33)*Math.exp(-t*14);
          break;
        case 'rasp': {
          const pulse=.32+.68*Math.pow(Math.max(0,Math.sin(t*43+t*t*27)),2);
          value=(smooth*.69+bright*.31)*pulse*(1-t/duration)
            +Math.sin(2*Math.PI*(78*t-19*t*t))*.15*Math.sin(t*8)**2;
          break;
        }
        case 'strain':
          value=(smooth*.33+Math.sin(2*Math.PI*(49*t+3*Math.sin(4*t)))*.21)
            *(.46+.54*Math.sin(t*22)**2)*Math.sin(Math.PI*t/duration);
          break;
        case 'shutter':
          value=(smooth*.72+bright*.28)*(.52+.48*Math.sin(t*68)**2)*Math.exp(-t*3.4)
            +Math.sin(2*Math.PI*(42*t-10*t*t))*.20*Math.exp(-t*4.2);
          break;
      }
      data[i]=value*Math.min(1,t/.005,(duration-t)/.033);
    }
    buffers.set(name,buffer);
    return buffer;
  }
  function play(name,volume=.55,pan=0,pitch=1){
    if(!context||context.state!=='running'||!mix||muted)return;
    const source=context.createBufferSource(),gain=context.createGain();
    source.buffer=sample(name);
    source.playbackRate.value=pitch;
    gain.gain.value=volume;
    source.connect(gain);
    let panner;
    if(context.createStereoPanner){
      panner=context.createStereoPanner();
      panner.pan.value=Math.max(-1,Math.min(1,pan));
      gain.connect(panner).connect(mix);
    }else gain.connect(mix);
    source.onended=()=>{source.disconnect();gain.disconnect();panner?.disconnect();};
    source.start();
  }
  let activeVoice;
  function stopVoice(){
    const clip=activeVoice;
    activeVoice=null;
    if(clip?.source){
      clip.source.onended=null;
      clip.source.stop();
      clip.source.disconnect();
    }
    clip?.finish();
  }
  function speak(encoded){
    stopVoice();
    if(!encoded||!context||context.state!=='running'||muted)return null;
    let finish;
    const done=new Promise(resolve=>{finish=resolve;});
    const clip={finish,source:null};
    activeVoice=clip;
    const bytes=Uint8Array.from(atob(encoded),character=>character.charCodeAt(0));
    context.decodeAudioData(bytes.buffer).then(buffer=>{
      if(activeVoice!==clip)return;
      const source=context.createBufferSource();
      clip.source=source;source.buffer=buffer;source.connect(voiceGain);
      source.onended=()=>{
        source.disconnect();
        if(activeVoice===clip)activeVoice=null;
        finish(true);
      };
      source.start();
    }).catch(()=>{
      if(activeVoice===clip)activeVoice=null;
      finish(false);
    });
    return done;
  }
  function toggle(){
    muted=!muted;
    if(muted)stopVoice();
    if(mix)mix.gain.value=muted?0:.8;
    if(music){music.muted=muted;if(!muted&&music.paused)music.play().catch(()=>{});}
    return !muted;
  }
  function setVoiceVolume(value){
    voiceVolume=value;
    if(voiceGain)voiceGain.gain.setTargetAtTime(value,context.currentTime,.025);
  }
  function setMusicVolume(value){
    musicVolume=value;
    if(musicGain)musicGain.gain.setTargetAtTime(value,context.currentTime,.025);
    else if(music)music.volume=value;
  }
  return {unlock,play,toggle,speak,stopVoice,startMusic,setVoiceVolume,setMusicVolume};
}
