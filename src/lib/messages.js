/* ------------------------------------------------------------------ */
/* Messages de prospection WhatsApp                                    */
/*                                                                     */
/* Servent à contacter les artisans dont la fiche a été importée       */
/* (donc « non vérifiée ») pour obtenir leur accord.                   */
/*                                                                     */
/* ⚠️ 3 variantes en arabe : on les alterne automatiquement, car       */
/*    envoyer un texte identique à beaucoup d'inconnus peut faire      */
/*    bloquer le numéro par WhatsApp (spam).                           */
/* ------------------------------------------------------------------ */

export const VARIANTES_AR = [
  // Version 1 — l'offre claire
  `السلام عليكم 🌹
أنا من موقع «Artisans DZ»، دليل الحرفيين في وهران.
حضرنالك صفحة إعلانية مجانية على الإنترنت لخدمتك في السباكة والتدفئة، فيها اسمك ورقم هاتفك، باش العملاء اللي يقلبو على سبّاك في وهران يلقاوك ويتصلو بيك بسهولة.
الصفحة مجانية 100% وما فيها حتى خلاص، وهدفها تجيبلك عملاء جداد.
إذا كنت موافق، نتحققو معاك من المعلومات في دقيقتين ونحطولك علامة «✅ متحقَّق منه» باش تبان أكثر في الموقع.
وفي أي وقت تقدر تبدّل ولا تحيّد الصفحة، بلا مشكل.
بارك الله فيك 🙏`,

  // Version 2 — directe et chaleureuse
  `السلام عليكم،
معاك من «Artisans DZ»، الدليل الإلكتروني للحرفيين في وهران.
رانا حطينا إعلان مجاني لخدمتك في السباكة والتدفئة في الموقع، بالاسم ورقم الهاتف، باش يوصلوك العملاء من وهران اللي يبحثو على سبّاك.
مجاني كامل، بلا خلاص، والهدف يجيبلك طلبات وعملاء جداد.
واش رايك نتحققو من المعلومات معاك في دقيقتين ونحطولك شارة «✅ متحقَّق منه»؟
وإذا حبيت تبدّل ولا تحيّد الصفحة، ديرها وقت ما تحب، بلا أي التزام.
شكرا، وربي يعاونك 💪`,

  // Version 3 — courte, pour les gens pressés
  `السلام عليكم،
أنا من موقع «Artisans DZ» — دليل الحرفيين في وهران.
خليتلك صفحة إعلانية مجانية في الموقع لخدمتك في السباكة، فيها اسمك ورقم هاتفك، باش يجيوك العملاء من وهران اللي يبحثو على سبّاك.
الصفحة مجانية 100%.
إذا موافق، نأكدو المعلومات في دقيقتين ونحطولك علامة «✅ متحقَّق منه».
وفي أي وقت تقدر تحيّد الصفحة، بلا مشكل. 🙏`,
]

export const MESSAGE_FR = `Bonjour,
Je vous contacte de la part de « Artisans DZ », l'annuaire des artisans d'Oran.
J'ai préparé pour votre activité une page publicitaire GRATUITE sur internet, avec votre nom et votre numéro : les habitants d'Oran qui cherchent un plombier pourront vous trouver et vous appeler facilement.
C'est 100 % gratuit, et le but est de vous amener de nouveaux clients.
Si vous êtes d'accord, on vérifie vos informations ensemble (2 minutes) et vous recevez le badge « ✅ Vérifié », qui met votre fiche en avant sur le site.
Vous pourrez modifier ou supprimer votre fiche à tout moment, sans engagement.
Merci et bon courage !`

// Petit hachage : donne toujours la même variante pour un artisan donné,
// mais répartit les artisans sur les 3 versions.
function hashStr(s) {
  let h = 0
  const str = String(s || '')
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0
  return h
}

export function messageProspectionAr(seed) {
  const i = Math.abs(hashStr(seed)) % VARIANTES_AR.length
  return VARIANTES_AR[i]
}
