import { Apple, Brain, CalendarCheck, HandHeart, type LucideIcon, Moon } from 'lucide-react';

export interface TipCategory {
    title: string;
    icon: LucideIcon;
    color: string;
    tips: string[];
}

export const TIP_CATEGORIES: TipCategory[] = [
    {
        title: 'Estrés y ansiedad',
        icon: Brain,
        color: 'text-violet-600 bg-violet-100 dark:text-violet-300 dark:bg-violet-500/15',
        tips: [
            'Antes de una clínica difícil, haz 3 respiraciones lentas: inhala por la nariz, exhala por la boca más largo de lo que inhalaste.',
            'Escribe en una lista lo que te preocupa. Sacarlo de tu cabeza reduce la sensación de saturación.',
            'Divide los temarios grandes en bloques pequeños. Terminar algo pequeño da más motivación que avanzar un poco en algo enorme.',
            'Un error con un paciente o en un examen no te define. Pregúntate qué aprendiste y qué harás distinto.',
            'Evita compararte con tus compañeros: cada quien avanza a su ritmo en la práctica clínica.',
        ],
    },
    {
        title: 'Sueño',
        icon: Moon,
        color: 'text-sky-600 bg-sky-100 dark:text-sky-300 dark:bg-sky-500/15',
        tips: [
            'Dormir es parte del estudio: la memoria se consolida mientras duermes. Desvelarte antes de un examen suele restar más de lo que suma.',
            'Intenta acostarte y despertar a la misma hora, incluso en fines de semana.',
            'Deja las pantallas 30 minutos antes de dormir; repasa flashcards en papel o escucha algo tranquilo.',
            'Si tomas siesta, que sea de 20 minutos y antes de las 4 p. m.',
        ],
    },
    {
        title: 'Alimentación e hidratación',
        icon: Apple,
        color: 'text-lime-700 bg-lime-100 dark:text-lime-300 dark:bg-lime-500/15',
        tips: [
            'Lleva una botella de agua a clínica: con el uniforme y el equipo de protección es fácil deshidratarse.',
            'No llegues en ayunas a una clínica larga; un snack con proteína (nueces, yogur) te mantiene estable.',
            'Modera el café: más de 3 tazas al día puede aumentar la ansiedad y afectar tu sueño.',
        ],
    },
    {
        title: 'Organización',
        icon: CalendarCheck,
        color: 'text-teal-700 bg-teal-100 dark:text-teal-300 dark:bg-teal-500/15',
        tips: [
            'Registra tus clínicas en el calendario con recordatorio para preparar material e instrumental con tiempo.',
            'Usa la técnica Pomodoro: 25 minutos de enfoque y 5 de descanso. Cada 4 bloques, toma un descanso largo.',
            'Repasa tus flashcards todos los días aunque sean 10 minutos; la constancia gana a los maratones.',
            'Planea tu semana el domingo: exámenes, entregas, clínicas y también tiempo libre.',
        ],
    },
    {
        title: 'Conexión y apoyo',
        icon: HandHeart,
        color: 'text-rose-600 bg-rose-100 dark:text-rose-300 dark:bg-rose-500/15',
        tips: [
            'Estudiar en grupo explicando temas a otros es una de las mejores formas de aprender.',
            'Habla con alguien de confianza cuando te sientas rebasado; no tienes que cargar todo solo.',
            'Reserva tiempo para algo que disfrutes fuera de la carrera: deporte, música, amigos.',
        ],
    },
];

export const ALL_TIPS = TIP_CATEGORIES.flatMap((c) => c.tips);

/** Pausas activas pensadas para la postura en clínica dental. */
export const ACTIVE_BREAKS = [
    { title: 'Cuello', body: 'Inclina la oreja hacia el hombro y sostén 15 s por lado. Luego lleva el mentón al pecho suavemente.' },
    { title: 'Hombros', body: 'Sube los hombros hacia las orejas, sostén 3 s y suéltalos. Repite 10 veces. Después haz círculos hacia atrás.' },
    { title: 'Muñecas y manos', body: 'Estira el brazo con la palma hacia arriba y jala suavemente los dedos hacia abajo 15 s. Abre y cierra los puños 10 veces.' },
    { title: 'Espalda', body: 'De pie, entrelaza las manos arriba de la cabeza y estírate hacia el techo. Luego inclínate un poco a cada lado.' },
    { title: 'Ojos (20-20-20)', body: 'Cada 20 minutos, mira algo a 6 metros (20 pies) de distancia durante 20 segundos para relajar la vista.' },
];

export const MOODS = [
    { emoji: '😄', label: 'Genial', advice: '¡Aprovecha la energía! Es un buen momento para los temas más difíciles.' },
    { emoji: '🙂', label: 'Bien', advice: 'Buen día para avanzar a ritmo constante. Prueba un par de bloques Pomodoro.' },
    { emoji: '😐', label: 'Normal', advice: 'Empieza con algo sencillo, como repasar flashcards, para tomar ritmo.' },
    { emoji: '😟', label: 'Estresado', advice: 'Haz un ejercicio de respiración antes de estudiar y divide tus pendientes en pasos pequeños.' },
    { emoji: '😩', label: 'Agotado', advice: 'Tu cuerpo pide descanso. Una pausa activa o dormir bien hoy puede rendir más que forzarte.' },
];
