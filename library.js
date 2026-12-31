const slides=[['sand','The red sail'],['fjord','The crossing'],['deck','On board']]
const pages=[
 ['I always saw a scene.','I’d take a handful of sticks and push them into the sand. A few lines drawn with a finger gave me a coastline.','I could still feel the sand under my knees. In my head, I was already out at sea.'],
 ['The weight of a costume','I loved the heavy costumes in the theatre. They changed the way I walked. By the time I reached the stage, I was already moving like someone else.','Sometimes I see a scene through a lens. Sometimes I want to be the one standing in the rain.'],
 ['The walk home','I put on an orchestral score and walk. A stretch of ordinary road becomes the opening shot of a film. I see someone crossing it, and I can feel how much it costs them to keep going.','I don’t always know the story yet. I know what the moment feels like.']]

const sections=['Photography','Motion','Worlds','Writing']
function defaults(){
 const items=[],add=(section,kind,src,title,body='')=>items.push({id:'original-'+items.length,section,kind,src,title,body,state:'live'})
 slides.forEach(([file,title])=>add('Photography','image',file+'.png',title))
 add('Motion','video','eclipse.mp4','Eclipse')
 add('Worlds','image','basalt.jpg','Basalt')
 add('Worlds','image','pantheon.jpg','Pantheon')
 pages.forEach(([title,...lines])=>add('Writing','text','',title,lines.join('\n\n')))
 return {order:sections.slice(),items}
}
