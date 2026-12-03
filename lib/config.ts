export const WHATSAPP_NUMBER = "5492478501830";
export const WHATSAPP_MESSAGE = "Hola! Quiero hacer una consulta sobre sus productos.";

export const whatsappLink = (msg: string = WHATSAPP_MESSAGE) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;