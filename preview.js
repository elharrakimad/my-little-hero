document.addEventListener("DOMContentLoaded",()=>{
  const API_BASE="https://my-little-hero.onrender.com";
  const orderButton=document.getElementById("orderButton");
  const coverBox=document.getElementById("generatedCoverBox");
  const booksBox=document.getElementById("generatedBooks");
  const titleList=document.getElementById("generatedCoverTitleList");
  const coverStatus=document.getElementById("coverStatus");

  if(!orderButton||!coverBox||!booksBox||!coverStatus)return;

  orderButton.disabled=true;
  orderButton.setAttribute("aria-disabled","true");

  window.generateStoryPreview=async({name,age,language,gender,themes,photoFile,parentPhone,parentEmail,customTheme,pack=1,bookStyle="coloring"})=>{
    if(window.location.protocol==="file:"){
      alert(document.documentElement.lang==="ar"
        ?"لإنشاء كتاب، افتح الموقع https://my-little-hero.online بدلاً من ملف HTML على جهازك."
        :"Pour créer un livre, ouvrez https://my-little-hero.online au lieu du fichier HTML sur votre ordinateur.");
      return false;
    }
    if(!name||!age||!gender||!photoFile||!themes?.length||!parentPhone)return false;


    window.mlhTrack?.('adventure_selected', {pack_id: pack});
    window.mlhTrack?.('preview_started', {pack_id: pack});
    const analyticsStarted = Date.now();
    window.MLH_ORDER_REF="";
    const form=new FormData();
    form.append("pack_id",String(pack));
    form.append("child_name",name);
    form.append("child_age",age);
    form.append("child_gender",gender);
    form.append("book_style",bookStyle);
    form.append("language",language||"Français");
    form.append("themes",JSON.stringify(themes));
    form.append("theme",themes[0]||"");
    form.append("parent_phone",parentPhone);
    form.append("parent_email",parentEmail||"");
    form.append("custom_theme",customTheme||"");
    form.append("photo",photoFile);

    const button=document.querySelector('[data-step="3"] .next');
    const originalLabel=button?.textContent||"Commencer mon histoire →";
    if(button){button.disabled=true;button.textContent=document.documentElement.lang==="ar"?"جارٍ إنشاء قصته…":"Création de son histoire…";}
    const waitMessage=document.getElementById("generationWait");
    if(waitMessage){
      waitMessage.textContent=document.documentElement.lang==="ar"
        ?"قد يستغرق إنشاء المعاينة المخصصة بعض الوقت. شكرًا على صبركم، يُرجى إبقاء هذه الصفحة مفتوحة."
        :"La création de votre aperçu personnalisé peut prendre un peu de temps. Merci de patienter et de garder cette page ouverte.";
      waitMessage.hidden=false;
    }

    coverStatus.textContent=document.documentElement.lang==="ar"?"نحن ننشئ كتبه…":"Nous créons ses livres…";
    orderButton.disabled=true;
    orderButton.setAttribute("aria-disabled","true");
    coverBox.hidden=true;
    booksBox.innerHTML="";
    titleList.innerHTML="";

    try{
      const response=await fetch(API_BASE+"/api/preview-cover",{method:"POST",body:form});
      let data={};
      try{data=await response.json();}catch(_){data={};}
      if(!response.ok)throw new Error(data.detail||"Erreur de génération.");
      const offer=window.MLH_PACKS?.[pack];
      const expectedPrice=offer?.style_prices?.[bookStyle]??offer?.price;
      if(data.pack_id!==pack||data.total_price!==expectedPrice)throw new Error("Le catalogue du serveur doit être mis à jour. Contactez-nous sur WhatsApp avant paiement.");
      if(!Array.isArray(data.covers)||!data.covers.length)throw new Error("Aucune couverture générée.");

      data.covers.forEach((cover,index)=>{
        const book=document.createElement("div");
        book.className="generated-book generated-book-"+data.covers.length+" book-index-"+index;
        const img=document.createElement("img");
        img.src=cover.cover_data_url;
        img.alt=cover.title||"Livre personnalisé";
        book.appendChild(img);
        booksBox.appendChild(book);

        const title=document.createElement("div");
        title.className="generated-cover-title-item";
        title.innerHTML="<b>"+(index+1)+"</b><span>"+escapeHtml(cover.title||"")+"</span>";
        titleList.appendChild(title);
      });

      window.MLH_ORDER_REF=data.order_ref;
      coverBox.hidden=false;
      coverStatus.textContent=document.documentElement.lang==="ar"?"كتبك جاهزة للمعاينة.":"Vos livres sont prêts à être découverts.";
      orderButton.disabled=false;
      orderButton.removeAttribute("aria-disabled");
      window.mlhTrack?.('preview_succeeded', {pack_id: pack, duration_ms: Math.min(3600000, Math.round(Date.now() - analyticsStarted))});
      return true;
    }catch(error){
      window.mlhTrack?.('preview_failed', {pack_id: pack});
      console.error(error);
      coverStatus.textContent=document.documentElement.lang==="ar"?"تعذر إنشاء المعاينة.":"Impossible de créer l’aperçu."; 
      alert(document.documentElement.lang==="ar"?"تعذر إنشاء الكتب الآن. يرجى المحاولة مرة أخرى.":"La création des livres a échoué. Veuillez réessayer.");
      return false;
    }finally{
      if(waitMessage)waitMessage.hidden=true;
      if(button){button.disabled=false;button.textContent=originalLabel;}
    }
  };

  function escapeHtml(value){
    return String(value).replace(/[&<>'"]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;","\"":"&quot;"}[char]));
  }
});
