export type SeedTopic = {
  id: string; weekId: string; scheduledDate: string; dayLabel: string;
  area: string; title: string; status: string;
};

export const seedWeeks = [
  { id: "2026-07-06", startDate: "2026-07-06", endDate: "2026-07-12", label: "Semana del 6 al 12 de julio" },
  { id: "2026-07-13", startDate: "2026-07-13", endDate: "2026-07-19", label: "Semana del 13 al 19 de julio" },
];

const w1 = "2026-07-06";
const w2 = "2026-07-13";
const t = (id:string, weekId:string, scheduledDate:string, dayLabel:string, area:string, title:string, status:string):SeedTopic => ({ id, weekId, scheduledDate, dayLabel, area, title, status });

export const seedTopics: SeedTopic[] = [
  t("jul06-01",w1,"2026-07-06","Lunes","GENERAL","Río Negro Bilingüe. Actualización del programa, esquema de tutorías y videos disponibles en la web.","Postergado"),
  t("jul06-02",w1,"2026-07-06","Lunes","GENERAL","Diplomado presencial intensivo en el Instituto Balseiro. Comunicación tras la entrega de diplomas del 3 de julio.","Publicado"),
  t("jul06-03",w1,"2026-07-06","Lunes","ENERGÍA ELÉCTRICA","Colocación de equipos registradores para diagnósticos energéticos en una empresa de Cipolletti.","Publicado"),
  t("jul06-04",w1,"2026-07-06","Lunes","DPA","Licitación Pública N.º 14/26 destinada a perforaciones.","Publicado"),
  t("jul06-05",w1,"2026-07-06","Lunes","AMBIENTE","Taller de Turismo de Naturaleza con Base Comunitaria en Chipauquil, Área Natural Protegida Meseta de Somuncurá.","Publicado"),
  t("jul06-06",w1,"2026-07-06","Lunes","AMBIENTE","Inspección del proyecto Calcatreu en Ingeniero Jacobacci.","Publicado"),
  t("jul06-07",w1,"2026-07-07","Martes","GENERAL","El Mundial de la Energía: comparativa entre Argentina, Egipto y Río Negro.","Publicado"),
  t("jul06-08",w1,"2026-07-07","Martes","ENERGÍA ELÉCTRICA","Estufas rusas: testimonios registrados en una fábrica de Cipolletti.","Publicado"),
  t("jul06-09",w1,"2026-07-07","Martes","GENERAL","Cursos de Alkemy: proceso de selección de las personas inscriptas y plazos de notificación.","Postergado"),
  t("jul06-10",w1,"2026-07-07","Martes","DPA","Inicio de la obra del partidor en Peñas Blancas, Concurso de Precios N.º 11/26.","Postergado"),
  t("jul06-11",w1,"2026-07-07","Martes","AMBIENTE","Fiscalización ambiental en la Cantera Puente Sur, Zona Andina.","Postergado"),
  t("jul06-12",w1,"2026-07-07","Martes","AMBIENTE","Inspección de la obra de VMOC en el Alto Valle.","Postergado"),
  t("jul06-13",w1,"2026-07-07","Martes","GENERAL","Día Mundial de la Conservación del Suelo.","Publicado"),
  t("jul06-14",w1,"2026-07-08","Miércoles","GENERAL","Avances de la Diplomatura en Programación y Análisis de Datos de la UBA.","Publicado"),
  t("jul06-15",w1,"2026-07-08","Miércoles","ENERGÍA ELÉCTRICA","Firma del traspaso de Céspedes–Río Colorado al Sistema Argentino de Interconexión.","Postergado"),
  t("jul06-16",w1,"2026-07-08","Miércoles","ENERGÍA EN TU HOGAR","Continuidad de la atención durante los días feriados.","Publicado"),
  t("jul06-17",w1,"2026-07-08","Miércoles","DPA","Apertura de la licitación para la adquisición de 250 tanques de reserva domiciliarios.","Publicado"),
  t("jul06-18",w1,"2026-07-08","Miércoles","AMBIENTE","Inspección a SAP en el Alto Valle y muestreo de biopilas.","Postergado"),
  t("jul06-19",w1,"2026-07-09","Jueves","ENERGÍA ELÉCTRICA","Estufas rusas: instalación piloto en Alto Valle y Villa Regina.","Postergado"),
  t("jul06-20",w1,"2026-07-09","Jueves","DPA","Gacetilla informativa sobre reúso en Río Negro.","Postergado"),
  t("jul06-21",w1,"2026-07-10","Viernes","MINERÍA","Participación en la Fiesta Nacional de la Matra y las Artesanías en Valcheta.","Publicado"),
  t("jul06-22",w1,"2026-07-11","Sábado","GENERAL","Día del Meteorólogo: información sobre las estaciones del DPA.","Publicado"),
  t("jul06-23",w1,"2026-07-12","Domingo","GENERAL","Día Provincial de la Mujer Petrolera.","Publicado"),

  t("jul13-01",w2,"2026-07-13","Lunes","GENERAL","Día del Trabajador de la Energía Eléctrica.","Publicado"),
  t("jul13-02",w2,"2026-07-13","Lunes","DPA","Inicio de obra en J.J. Gómez, Licitación Privada 02/26.","Planificado"),
  t("jul13-03",w2,"2026-07-13","Lunes","GENERAL","Cursos de Alkemy: selección de personas inscriptas e inicio del cursado.","Planificado"),
  t("jul13-04",w2,"2026-07-13","Lunes","AMBIENTE","Inspecciones en plantas de diatomita en Jacobacci.","Planificado"),
  t("jul13-05",w2,"2026-07-13","Lunes","ENERGÍA ELÉCTRICA","Obras eléctricas en Villa Llanquín.","Publicado"),
  t("jul13-06",w2,"2026-07-13","Lunes","DPA","Gacetilla sobre reúso en Río Negro.","Planificado"),
  t("jul13-07",w2,"2026-07-14","Martes","DPA","Finalización de obras de revestimiento de canales en Lamarque y Luis Beltrán.","Planificado"),
  t("jul13-08",w2,"2026-07-14","Martes","AMBIENTE","Inspección a la EESS YPF Melipal, en la zona andina.","Planificado"),
  t("jul13-09",w2,"2026-07-14","Martes","AMBIENTE","Inspección de canteras por remediación de suelos.","Planificado"),
  t("jul13-10",w2,"2026-07-14","Martes","ÁREAS INDUSTRIALES","Autorización para el ingreso de buques de mayor porte al puerto de San Antonio Este.","Planificado"),
  t("jul13-11",w2,"2026-07-15","Miércoles","GENERAL","El Mundial de la Energía: Argentina vs. Inglaterra.","Publicado"),
  t("jul13-12",w2,"2026-07-15","Miércoles","ENERGÍA EN TU HOGAR","Actualización de recargas de garrafas y garrafones.","Planificado"),
  t("jul13-13",w2,"2026-07-15","Miércoles","AMBIENTE","Inspección de Residuos Especiales en Perito Moreno.","Planificado"),
  t("jul13-14",w2,"2026-07-15","Miércoles","DPA","Inicio de obra en J.J. Gómez.","Planificado"),
  t("jul13-15",w2,"2026-07-15","Miércoles","DPA","Producción en IDEVI sobre obra junto al Gobierno.","Planificado"),
  t("jul13-16",w2,"2026-07-15","Miércoles","DPA","Actividades durante las vacaciones en el Museo del Agua.","Planificado"),
  t("jul13-17",w2,"2026-07-16","Jueves","ENERGÍA ELÉCTRICA","Registro de resultados de diagnóstico energético con participación del INTI en General Roca.","Planificado"),
  t("jul13-18",w2,"2026-07-16","Jueves","DPA","Actividades durante las vacaciones en el Museo del Agua.","Planificado"),
  t("jul13-19",w2,"2026-07-16","Jueves","DPA","Licitación para adquirir 250 tanques de reserva domiciliaria.","Planificado"),
  t("jul13-20",w2,"2026-07-17","Viernes","GENERAL","Río Negro Bilingüe: estado, tutorías y videos disponibles en la web.","Planificado"),
  t("jul13-21",w2,"2026-07-17","Viernes","AMBIENTE","Día del Defensor del Medio Ambiente.","Planificado"),
  t("jul13-22",w2,"2026-07-17","Viernes","DPA","Inicio de obra en Fernández Oro, Licitación Privada 11/26.","Planificado"),
  t("jul13-23",w2,"2026-07-17","Viernes","GENERAL","Campaña Aves Rionegrinas: nueva publicación en redes.","Planificado"),
  t("jul13-24",w2,"2026-07-18","Sábado","DPA","Actividades durante las vacaciones en el Museo del Agua.","Planificado"),
];
