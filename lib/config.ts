export const WHATSAPP_NUMBER = "5492478501830";
export const WHATSAPP_MESSAGE = "Hola! Quiero hacer una consulta sobre sus productos.";

export const whatsappLink = (msg: string = WHATSAPP_MESSAGE) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;

// ✏️ Redes sociales: pegá el link completo. Las que dejes vacías no se muestran.
export const SOCIALS = {
  instagram: "", // ej: "https://instagram.com/tu_usuario"
  tiktok: "",
  facebook: "",
};

// ✏️ Datos de contacto (lo que dejes vacío no se muestra)
export const CONTACT = {
  email: "",
  horario: "Lun a Sáb de 9 a 20 hs",
  zona: "",
};

// ✏️ Beneficios de la banda: poné SOLO lo que sea cierto en tu negocio
export const BENEFITS = [
  { icon: "🔒", title: "Pago seguro", text: "Pagá con Mercado Pago" },
  { icon: "💬", title: "Atención por WhatsApp", text: "Respondemos tus consultas" },
  { icon: "📦", title: "Seguimiento del pedido", text: "Te avisamos cada paso" },
  { icon: "⚡", title: "Compra simple", text: "Pedí en pocos pasos" },
];

// ✏️ Leyenda del pie de página (agregá las que exija la normativa)
export const LEGAL_NOTICE = "Prohibida la venta a menores de edad.";