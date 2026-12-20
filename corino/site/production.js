// O ZIP de produção é hospedado em blocos para dispensar Git LFS nos projetos consumidores.
document.querySelector('#production').onclick=async function(){
  const status=document.querySelector('#progress')
  this.disabled=true
  try {
    const root=location.protocol==='file:'?'https://keycoresh.github.io/stickers-keycore/corino/':'./'
    const parts=[]
    let next=0,done=0
    async function fetchPart(){
      while(next<16){
        const i=next++
        const url=root+'production/Corino-'+String(i).padStart(2,'0')
        let response=await fetch(url)
        if(!response.ok)response=await fetch(url,{cache:'reload'})
        if(!response.ok)throw Error('Bloco indisponível')
        parts[i]=await response.arrayBuffer()
        status.textContent='Baixando o pacote · '+Math.round(++done/16*100)+'%'
      }
    }
    status.textContent='Preparando arquivos…'
    await Promise.all(Array.from({length:3},fetchPart))
    const archive=new Blob(parts,{type:'application/zip'})
    if(crypto.subtle){
      const bytes=await crypto.subtle.digest('SHA-256',await archive.arrayBuffer())
      const digest=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
      if(digest!=='41437afa2c1504e217a2dca6ec1b031364db515aef799b377613eaa47607e7b6')throw Error('Arquivo incompleto')
    }
    const a=document.createElement('a')
    a.href=URL.createObjectURL(archive)
    a.download='Corino-Producao.zip'
    document.body.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(a.href),90000)
    status.textContent='Pacote pronto. Confira os downloads do navegador.'
  }catch(err){
    status.textContent='Não foi possível concluir o download. Verifique sua conexão e tente novamente.'
    console.error(err)
  }finally{this.disabled=false}
}
