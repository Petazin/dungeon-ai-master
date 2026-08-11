# Dungeon AI Master - Documentación del Proyecto

## 🎯 Objetivo
El objetivo principal de **Dungeon AI Master** es proporcionar una plataforma interactiva y persistente donde la inteligencia artificial de Google (Gemini) asume el rol de un **Dungeon Master (Maestro del Calabozo)** en juegos de rol de mesa (RPG), como Dungeons & Dragons. La aplicación permite a los jugadores embarcarse en campañas épicas, interactuando con un mundo narrado, dirigido y reaccionando de manera dinámica a través de la IA basándose en reglas y *lore* personalizables.

## 🚀 Modo de Uso
La experiencia de usuario está estructurada para que sea intuitiva y fuertemente inmersiva:

1. **Autenticación**: El usuario ingresa a la aplicación ("Enter the Realm") usando su cuenta de Google mediante autenticación segura.
2. **Panel Principal (Dashboard)**:
   - **Crear Nueva Campaña**: El jugador puede forjar un nuevo mundo definiendo su nombre, descripción, y lo más importante: **El Lore y las Reglas** (Sourcebook). Aquí se puede pegar información sobre monstruos, misiones principales y secretos que la IA usará como contexto absoluto.
   - **Unirse a Campaña**: Ingresando un ID de campaña proporcionado por otro jugador (dueño de la campaña), es posible unirse a partidas existentes.
3. **Vista de Campaña (Campaign View)**:
   - **Crear Personaje**: Al ingresar a una campaña, el jugador debe crear su personaje (nombre, raza, clase, nivel) que lo representará en el mundo.
   - **Interacción con el DM (IA)**: A través de un chat en tiempo real, el jugador describe sus acciones ("¿Qué hace tu personaje?").
   - **Respuestas Narrativas**: Gemini procesa la acción y el contexto del mundo para generar la consecuencia y continuar la narrativa.
   - **Dictado de Voz**: Integración de reconocimiento de voz para que el usuario dicte sus acciones hablando directamente (configurado principalmente en español).
   - **Texto a Voz (TTS)**: Los mensajes del Dungeon Master y NPCs pueden ser leídos en voz alta con diferentes tonos de voz sintéticos para mayor inmersión.

## ⚙️ Aspectos Técnicos

El proyecto está construido bajo una arquitectura moderna centrada en el ecosistema Frontend moderno de React y Serverless Backend con Firebase.

### Stack Tecnológico
*   **Framework Principal**: React 19 con Vite (Empaquetador ultrarrápido).
*   **Lenguaje**: TypeScript, para asegurar tipado estático y código robusto.
*   **Base de Datos y Autenticación**: Firebase (Auth con Google, Firestore Database en tiempo real).
*   **Inteligencia Artificial**: API de Gemini (`@google/genai`) para la generación de la narrativa, alimentando un prompt del sistema (DM) con el "Knowledge Base" (Lore).
*   **Estilos y UI**:
    *   Tailwind CSS (v4) para el estilizado por utilidades.
    *   Shadcn UI y Base UI para componentes pre-construidos accesibles (Botones, Diálogos, Tarjetas, Inputs).
    *   Lucide React para la iconografía.
    *   Motion para animaciones fluidas.
*   **Estado Global**: Zustand y Firebase Snapshots (para reactividad en tiempo real de la base de datos).

### Estructura de Datos (Firestore)
*   `users`: Almacena información básica de los usuarios registrados (email, nombre).
*   `campaigns`: Contiene la información de los mundos (nombre, descripción, `knowledgeBase` / reglas, array de `members`, ID del creador).
    *   Subcolección `messages`: Historial de chat (mensajes del tipo 'player', 'dm' o 'system').
    *   Subcolección `characters`: Fichas de personaje de los jugadores en la campaña respectiva.

### Aspecto Visual
Posee una temática **Dark Fantasy (Fantasía Oscura)**. Utiliza paletas de colores basadas en tonos de piedra (`stone`), ámbar (`amber`) y oscuros intensos (`#0c0a09`) para evocar la sensación de calabozos, pergaminos antiguos y magia. Utiliza fuentes serifas tipográficas para dar la sensación de lectura de una novela clásica o manual de rol tradicional. Incorpora gradientes sutiles y bordes semi-transparentes para separar el chat, el menú lateral del estado del jugador y el área de entrada.

## 🌟 Fin de la App (Propósito Final)
El propósito final de la aplicación es **democratizar y facilitar la experiencia de los juegos de rol**. 

A menudo, organizar partidas de rol es complejo porque requiere que una persona prepare exhaustivamente el mundo y actúe como Dungeon Master durante horas, además de la dificultad de reunir a todos los jugadores físicamente. **Dungeon AI Master** resuelve esto al convertir a la IA en un DM incansable, consistente y altamente creativo que conoce de memoria todo el lore introducido por el creador. 

Permite disfrutar de la magia narrativa de D&D de manera solitaria o asíncrona con amigos, garantizando una aventura perpetua y personalizada de alta calidad.
