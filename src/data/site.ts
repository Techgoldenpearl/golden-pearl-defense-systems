/**
 * All site copy lives here so it can be edited without touching components.
 *
 * NOTE: product specifications below are INDICATIVE PLACEHOLDERS written for
 * layout purposes. Replace them with verified figures before going live.
 */

export const company = {
  name: "Golden Pearl Defense Systems",
  short: "Golden Pearl",
  tagline: "Technology that Safeguards the Nation",
  email: "contact@goldenpearldefensesystems.com",
  phone: "7999994187",
  phoneDisplay: "+91 79999 94187",
  address: "Mhow, Indore (MP), India",
  year: 2026,
  established: "Indore, India",
};

export type Spec = { label: string; value: string };

export type Product = {
  slug: string;
  code: string;
  name: string;
  category: string;
  tagline: string;
  summary: string;
  overview: string[];
  highlights: Spec[];
  specs: Spec[];
  features: { title: string; text: string }[];
  telemetry: string[];
  /** Named versions of the same product. Leave the name empty until it is announced. */
  variants?: { code: string; name: string; note: string }[];
};

export const products: Product[] = [
  {
    slug: "interceptor-drone",
    code: "GP-01",
    name: "Interceptor Drone",
    category: "Counter-UAS / Air Defence",
    tagline: "Hunts what radar can only watch.",
    summary:
      "A high-speed autonomous interceptor that launches in seconds, closes on hostile drones and defeats them before they reach what you protect.",
    overview: [
      "Low-cost attack drones have changed the arithmetic of air defence. Firing a missile worth a hundred times its target is not a strategy that scales.",
      "The Interceptor Drone answers mass with mass. It is cued by ground sensors, guides itself through the terminal phase with an onboard seeker, and costs a fraction of the threat it removes.",
    ],
    highlights: [
      { label: "Top speed", value: "300+ km/h" },
      { label: "Launch readiness", value: "< 10 s" },
      { label: "Intercept envelope", value: "10 km" },
    ],
    specs: [
      { label: "Role", value: "Hard-kill counter-UAS interceptor" },
      { label: "Top speed", value: "300+ km/h" },
      { label: "Engagement range", value: "Up to 10 km" },
      { label: "Service ceiling", value: "5,000 m AMSL" },
      { label: "Guidance", value: "Radar / RF cue, EO-IR terminal seeker" },
      { label: "Autonomy", value: "Onboard AI tracking, operator-on-the-loop" },
      { label: "Launch", value: "Vertical, tube or pad" },
      { label: "Recovery", value: "Returns and lands when no engagement occurs" },
    ],
    features: [
      {
        title: "Terminal autonomy",
        text: "An onboard seeker and vision processor hold the track through the final seconds, when links are most contested.",
      },
      {
        title: "Built on our own avionics",
        text: "Flight controller, ESC and GNSS are designed in-house, so performance is tuned as one system rather than assembled from parts.",
      },
      {
        title: "Salvo ready",
        text: "Multiple interceptors launch against a raid and are assigned targets automatically by the ground station.",
      },
      {
        title: "Cost-matched defence",
        text: "Designed for volume production so the defender is not outspent by the attacker.",
      },
    ],
    telemetry: ["TRACK_07 = ACQUIRED", "SEEKER = LOCK", "CLOSURE = 86 M/S", "STATE = TERMINAL"],
    // Four interceptor types are planned. Fill in each name when it is announced.
    variants: [
      { code: "TYPE 01", name: "", note: "Name to be announced" },
      { code: "TYPE 02", name: "", note: "Name to be announced" },
      { code: "TYPE 03", name: "", note: "Name to be announced" },
      { code: "TYPE 04", name: "", note: "Name to be announced" },
    ],
  },
  {
    slug: "interceptor-missile",
    code: "GP-02",
    name: "Interceptor Missile",
    category: "Short-Range Air Defence",
    tagline: "When seconds are all you have.",
    summary:
      "A compact, canister-launched interceptor for the threats that are too fast or too high for a drone to reach.",
    overview: [
      "Some targets leave no time for a chase. The Interceptor Missile covers the upper band of the short-range envelope with a solid motor, agile control surfaces and a terminal seeker.",
      "It shares its command link, launcher interface and ground software with the Interceptor Drone, so a single battery can choose the right effector for each track.",
    ],
    highlights: [
      { label: "Speed class", value: "Supersonic" },
      { label: "Reaction time", value: "< 5 s" },
      { label: "Launcher", value: "Multi-cell canister" },
    ],
    specs: [
      { label: "Role", value: "Short-range surface-to-air interceptor" },
      { label: "Speed class", value: "Supersonic" },
      { label: "Engagement range", value: "Up to 15 km" },
      { label: "Propulsion", value: "Solid rocket motor" },
      { label: "Guidance", value: "Command mid-course, terminal seeker" },
      { label: "Control", value: "Canard and tail-fin actuation" },
      { label: "Launcher", value: "Sealed multi-cell canister" },
      { label: "Integration", value: "Common C2 with Interceptor Drone" },
    ],
    features: [
      {
        title: "Layered with the drone",
        text: "One fire-control picture, two effectors. The system recommends missile or drone by target speed, altitude and cost.",
      },
      {
        title: "Sealed round",
        text: "Stored and transported in its launch canister, with no field assembly before firing.",
      },
      {
        title: "High-g airframe",
        text: "Control surfaces and structure are sized for hard terminal manoeuvres against evasive targets.",
      },
      {
        title: "Mobile or fixed",
        text: "The launcher mounts on a light vehicle, a trailer or a fixed site with the same interface.",
      },
    ],
    telemetry: ["CELL_03 = ARMED", "MOTOR = IGNITION", "MIDCOURSE = UPLINK", "SEEKER = ACTIVE"],
  },
  {
    slug: "gps",
    code: "GP-03",
    name: "GPS",
    category: "Navigation / GNSS",
    tagline: "Position you can trust under pressure.",
    summary:
      "A multi-band, multi-constellation GNSS receiver with integrated compass, hardened against jamming and spoofing.",
    overview: [
      "Navigation is the first thing an adversary attacks. Our GNSS module tracks several constellations on several bands at once, and cross-checks them so that one corrupted signal does not move the aircraft.",
      "It is the same receiver that flies on our interceptors, offered as a drop-in module for other unmanned platforms.",
    ],
    highlights: [
      { label: "Constellations", value: "GPS · NavIC · GLONASS · Galileo" },
      { label: "Update rate", value: "25 Hz" },
      { label: "RTK accuracy", value: "cm-level" },
    ],
    specs: [
      { label: "Constellations", value: "GPS, NavIC, GLONASS, Galileo, BeiDou" },
      { label: "Bands", value: "Multi-band L1 / L5" },
      { label: "Update rate", value: "Up to 25 Hz" },
      { label: "Position accuracy", value: "1.5 m standalone, cm-level with RTK" },
      { label: "Resilience", value: "Jamming detection, spoofing rejection" },
      { label: "Compass", value: "Integrated 3-axis magnetometer" },
      { label: "Interface", value: "UART, DroneCAN" },
      { label: "Supply", value: "5 V" },
    ],
    features: [
      {
        title: "Interference aware",
        text: "Reports jamming and spoofing indicators to the flight controller so the aircraft can fall back gracefully.",
      },
      {
        title: "NavIC native",
        text: "Tracks India's regional constellation alongside global systems for stronger geometry over the subcontinent.",
      },
      {
        title: "Fast first fix",
        text: "Hot-start in seconds, which matters when an interceptor has to launch immediately.",
      },
      {
        title: "Drop-in",
        text: "Standard connectors and protocols for open-source and proprietary autopilots.",
      },
    ],
    telemetry: ["SATS = 31", "HDOP = 0.6", "FIX = RTK_FIXED", "JAM_IND = NOMINAL"],
  },
  {
    slug: "flight-controller",
    code: "GP-04",
    name: "Flight Controller",
    category: "Avionics",
    tagline: "The decision loop, in 36 millimetres.",
    summary:
      "A high-rate autopilot with redundant inertial sensing, built for airframes that manoeuvre at the edge of their envelope.",
    overview: [
      "An interceptor is only as good as its control loop. Our flight controller runs fast inner loops on a high-performance processor, with redundant IMUs that are vibration-isolated and temperature-calibrated at the factory.",
      "Every board is designed, assembled and tested in-house, which gives full traceability of both the hardware and the firmware that flies on it.",
    ],
    highlights: [
      { label: "Processor", value: "480 MHz MCU" },
      { label: "Inertial sensing", value: "Dual redundant IMU" },
      { label: "Loop rate", value: "8 kHz" },
    ],
    specs: [
      { label: "Processor", value: "32-bit, 480 MHz, FPU" },
      { label: "IMU", value: "Dual, isolated, temperature-calibrated" },
      { label: "Barometer", value: "High-resolution, onboard" },
      { label: "Control loop", value: "Up to 8 kHz" },
      { label: "Outputs", value: "8 motor / servo channels" },
      { label: "Interfaces", value: "6 × UART, CAN, I²C, SPI, USB-C" },
      { label: "Input voltage", value: "3S – 8S" },
      { label: "Mounting", value: "30.5 × 30.5 mm" },
    ],
    features: [
      {
        title: "Redundant sensing",
        text: "Two inertial units are monitored continuously, and the autopilot switches over on disagreement without loss of control.",
      },
      {
        title: "Secure by design",
        text: "Signed firmware and a locked boot chain keep unknown code off the aircraft.",
      },
      {
        title: "Black-box logging",
        text: "High-rate onboard logging for tuning, test and post-mission analysis.",
      },
      {
        title: "Open interfaces",
        text: "Standard connectors and protocols for payloads, companion computers and data links.",
      },
    ],
    telemetry: ["LOOP = 8.0 KHZ", "IMU_A/B = AGREE", "CPU = 31%", "MODE = GUIDED"],
    variants: [
      { code: "TYPE 01", name: "Niyantrak F405", note: "Built around an F405-class processor." },
      { code: "TYPE 02", name: "Niyantrak H7", note: "Built around an H7-class processor, with dual inertial sensors." },
      { code: "TYPE 03", name: "Niyantrak X", note: "Full details to be announced." },
    ],
  },
  {
    slug: "drone-factory",
    code: "GP-05",
    name: "Drone Factory",
    category: "Manufacturing",
    tagline: "Deterrence is a production problem.",
    summary:
      "An integrated production line that takes airframes and avionics from bare board to flight-tested system under one roof.",
    overview: [
      "The side that can build faster holds the advantage. Our factory brings electronics assembly, airframe fabrication, final integration and flight test into a single line.",
      "Each unit carries a digital record from the first solder joint to its acceptance flight, and the line is modular so capacity grows by adding cells rather than buildings.",
    ],
    highlights: [
      { label: "Line", value: "Board to flight test" },
      { label: "Traceability", value: "Per-unit digital record" },
      { label: "Scaling", value: "Modular cells" },
    ],
    specs: [
      { label: "Scope", value: "PCB assembly, airframe, integration, test" },
      { label: "Electronics", value: "In-house SMT line and inspection" },
      { label: "Airframe", value: "Composite and precision-machined parts" },
      { label: "Calibration", value: "Automated IMU and ESC calibration" },
      { label: "Acceptance", value: "End-of-line functional and flight test" },
      { label: "Traceability", value: "Serialised, per-unit build record" },
      { label: "Capacity", value: "Scales by adding production cells" },
      { label: "Supply chain", value: "Critical electronics designed in-house" },
    ],
    features: [
      {
        title: "One roof",
        text: "Design engineers sit next to the line. A change on Monday is flying by Friday.",
      },
      {
        title: "Tested, every unit",
        text: "No sampling. Each system is powered, calibrated and flown before it ships.",
      },
      {
        title: "Built to surge",
        text: "Standardised cells let output ramp in weeks when demand rises.",
      },
      {
        title: "Sovereign supply",
        text: "Controlling the flight-critical electronics removes the dependencies that stall other programmes.",
      },
    ],
    telemetry: ["XRAY_SCAN = ACTIVE", "LINE_02 = RUNNING","CELL_YIELD = 99.2%", "UNIT_0418 = FLIGHT_TEST", "QA = PASS"],
  },
  {
    slug: "esc",
    code: "GP-06",
    name: "ESC",
    category: "Propulsion Electronics",
    tagline: "Every amp, under command.",
    summary:
      "A 4-in-1 ESC that delivers high continuous current with the fast throttle response an interceptor demands.",
    overview: [
      "Thrust response decides whether an interceptor makes the turn. Our ESC drives four motors from one compact board, with low-resistance power stages and real-time telemetry back to the flight controller.",
      "It is tuned together with our flight controller and motors, and protected against the faults that end missions: over-current, over-temperature and desync.",
    ],
    highlights: [
      { label: "Continuous current", value: "65 A × 4" },
      { label: "Input", value: "3S – 8S" },
      { label: "Telemetry", value: "Bidirectional" },
    ],
    specs: [
      { label: "Configuration", value: "4-in-1" },
      { label: "Continuous current", value: "65 A per channel" },
      { label: "Burst current", value: "80 A per channel" },
      { label: "Input voltage", value: "3S – 8S LiPo" },
      { label: "Processor", value: "32-bit" },
      { label: "Protocol", value: "DShot 300 / 600 / 1200" },
      { label: "Telemetry", value: "RPM, current, voltage, temperature" },
      { label: "Mounting", value: "30.5 × 30.5 mm" },
    ],
    features: [
      {
        title: "Fast response",
        text: "High PWM frequency and tuned gate drive give crisp throttle steps and smooth low-end control.",
      },
      {
        title: "Thermal headroom",
        text: "Low-resistance MOSFETs and a full-board heat spreader hold temperature at sustained high current.",
      },
      {
        title: "Fault protection",
        text: "Over-current, over-temperature and desync recovery protect the aircraft mid-flight.",
      },
      {
        title: "Closed-loop RPM",
        text: "Per-motor RPM telemetry enables precise filtering and thrust control in the autopilot.",
      },
    ],
    telemetry: ["BUS = 29.6 V", "I_TOTAL = 142 A", "FET_TEMP = 61 C", "RPM_SYNC = OK"],
  },
  {
    slug: "quadcopter",
    code: "GP-07",
    name: "Quadcopter Drone",
    category: "Multirotor UAS",
    tagline: "A steady eye, wherever you point it.",
    summary:
      "A rugged multirotor for surveillance, mapping and payload delivery, flown entirely on our own flight controller, ESCs and GNSS.",
    overview: [
      "Most multirotors are assembled from other companies' electronics. Ours is built around the avionics we design ourselves, so the airframe, the autopilot and the power system are tuned as one aircraft.",
      "Folding carbon arms and a quick-release payload bay let one airframe move between observation, mapping and delivery roles in minutes.",
    ],
    highlights: [
      { label: "Endurance", value: "40+ min" },
      { label: "Payload", value: "Up to 2 kg" },
      { label: "Deploy time", value: "< 3 min" },
    ],
    specs: [
      { label: "Configuration", value: "Quad-X, folding arms" },
      { label: "Airframe", value: "Carbon-fibre plate and tube" },
      { label: "Endurance", value: "40+ minutes" },
      { label: "Payload", value: "Up to 2 kg, quick-release" },
      { label: "Sensor", value: "Stabilised EO / IR gimbal" },
      { label: "Navigation", value: "Multi-band GNSS and compass" },
      { label: "Autonomy", value: "Waypoints, return-to-launch, geofence" },
      { label: "Avionics", value: "In-house FC, ESC, GNSS and radio link" },
    ],
    features: [
      { title: "One stack, one aircraft", text: "Every flight-critical board on the aircraft is our own design, tuned together and supported by one team." },
      { title: "Stabilised sensor", text: "A three-axis gimbal holds the camera on target through wind and manoeuvre." },
      { title: "Field ready", text: "Arms fold and the battery swaps without tools, so the aircraft is back in the air in minutes." },
      { title: "Fails safe", text: "Loss of link or low battery triggers an automatic return and landing." },
    ],
    telemetry: ["ALT = 62 M", "GIMBAL = STABILISED", "LINK = 98%", "MODE = LOITER"],
  },
  {
    slug: "vtol",
    code: "GP-08",
    name: "VTOL Drone",
    category: "Fixed-Wing VTOL UAS",
    tagline: "Range without a runway.",
    summary:
      "A fixed-wing aircraft that lifts off and lands vertically, then cruises on its wing for long-range surveillance and mapping.",
    overview: [
      "Multirotors run out of battery. Fixed-wing aircraft need a runway. A VTOL does neither: four lift rotors take it straight up, a pusher propeller takes over, and the wing does the work for the rest of the mission.",
      "The transition between hover and cruise is flown automatically by our flight controller, which blends rotor thrust and control-surface authority through the changeover.",
    ],
    highlights: [
      { label: "Endurance", value: "2+ hours" },
      { label: "Launch area", value: "5 m × 5 m" },
      { label: "Transition", value: "Automatic" },
    ],
    specs: [
      { label: "Configuration", value: "Quad-plane with pusher propeller" },
      { label: "Take-off and landing", value: "Vertical, no runway or launcher" },
      { label: "Endurance", value: "2+ hours in cruise" },
      { label: "Cruise speed", value: "70 – 90 km/h" },
      { label: "Payload", value: "Mapping or EO / IR sensor" },
      { label: "Navigation", value: "Multi-band GNSS, airspeed, compass" },
      { label: "Autonomy", value: "Full mission from take-off to landing" },
      { label: "Avionics", value: "In-house FC, ESC, GNSS and radio link" },
    ],
    features: [
      { title: "Automatic transition", text: "The autopilot manages the change from rotor-borne to wing-borne flight and back, with no pilot input." },
      { title: "Wing-borne efficiency", text: "In cruise the lift rotors stop and stow in line with the airflow, so the wing carries the aircraft." },
      { title: "Launch from anywhere", text: "A clearing the size of a parking space is enough." },
      { title: "Long legs", text: "Covers corridor, border and area surveys that would take a multirotor several battery changes." },
    ],
    telemetry: ["PHASE = TRANSITION", "AIRSPEED = 21 M/S", "LIFT_ROTORS = STOWED", "MODE = AUTO"],
  },
  {
    slug: "elrs",
    code: "GP-09",
    name: "ELRS Receiver",
    category: "Radio Control Link",
    tagline: "The link that holds at the edge of range.",
    summary: "A postage-stamp 2.4 GHz long-range control receiver, compatible with the open ExpressLRS protocol.",
    overview: [
      "The control link is the thread the whole aircraft hangs from. Our receiver uses long-range spread-spectrum modulation to hold that thread at distances and in interference where ordinary radios drop out.",
      "It speaks the open ExpressLRS protocol, so it pairs with widely used transmitters, and it reports link quality back to the pilot in real time.",
    ],
    highlights: [
      { label: "Band", value: "2.4 GHz" },
      { label: "Packet rate", value: "Up to 500 Hz" },
      { label: "Size", value: "12 × 19 mm" },
    ],
    specs: [
      { label: "Protocol", value: "ExpressLRS-compatible" },
      { label: "Frequency", value: "2.4 GHz ISM band" },
      { label: "Modulation", value: "LoRa / FLRC" },
      { label: "Packet rate", value: "50 – 500 Hz" },
      { label: "Telemetry", value: "Bidirectional link statistics" },
      { label: "Antenna", value: "U.FL dipole" },
      { label: "Interface", value: "CRSF over UART" },
      { label: "Supply", value: "5 V" },
    ],
    features: [
      { title: "Long-range modulation", text: "Spread-spectrum modulation recovers packets from far below the noise floor." },
      { title: "Low latency", text: "High packet rates keep stick-to-motor delay small enough for fast interceptors." },
      { title: "Open ecosystem", text: "Works with ExpressLRS transmitters and configuration tools already in the field." },
      { title: "Tiny footprint", text: "Small and light enough to fit any airframe, from racing quads to fixed-wing." },
    ],
    telemetry: ["LQ = 100%", "RSSI = -62 DBM", "RATE = 500 HZ", "LINK = BOUND"],
  },
  {
    slug: "thrust-bench",
    code: "GP-10",
    name: "Thrust Bench",
    category: "Propulsion Test",
    tagline: "Measure the motor before you trust it.",
    summary: "A motor and propeller test stand that records thrust, torque, RPM, voltage, current and efficiency through a programmed throttle profile.",
    overview: [
      "A propulsion system is only understood once it has been measured. The thrust bench holds a motor and propeller on a calibrated load cell and runs them through a repeatable throttle profile.",
      "We built it to characterise our own motors and ESCs. It is the same bench we now offer to drone makers, labs and training institutes.",
    ],
    highlights: [
      { label: "Measures", value: "Thrust · torque · RPM" },
      { label: "Electrical", value: "Voltage · current · power" },
      { label: "Profiles", value: "Programmable" },
    ],
    specs: [
      { label: "Thrust", value: "Calibrated load cell" },
      { label: "Torque", value: "Reaction-torque sensing" },
      { label: "Speed", value: "Optical or electrical RPM" },
      { label: "Electrical", value: "Voltage, current, power" },
      { label: "Derived", value: "Efficiency in g/W, thermal rise" },
      { label: "Control", value: "Programmable throttle profiles" },
      { label: "Safety", value: "Guarded propeller arc, emergency stop" },
      { label: "Output", value: "Live plots and exported data logs" },
    ],
    features: [
      { title: "Repeatable profiles", text: "Step, ramp and sweep profiles run identically every time, so results can be compared across builds." },
      { title: "Whole-system view", text: "Mechanical and electrical measurements are logged on one time base." },
      { title: "Built for safety", text: "The propeller runs behind a guard, with an emergency stop within reach." },
      { title: "Teaching tool", text: "Clear enough for a classroom, accurate enough for a design review." },
    ],
    telemetry: ["THRUST = 2.48 KGF", "RPM = 8,420", "I = 31.6 A", "EFF = 5.2 G/W"],
  },
  {
    slug: "test-rig",
    code: "GP-11",
    name: "Test Rig",
    category: "Flight-Control Test",
    tagline: "Tune the aircraft before it leaves the ground.",
    summary: "A three-axis gimbal rig that holds a drone at its centre of gravity, so attitude control can be tuned and verified safely indoors.",
    overview: [
      "The first flight of a new airframe is the most dangerous one. The test rig removes that risk: the drone is held at its centre of gravity inside three free-turning rings, with its motors running, and can rotate but not fly away.",
      "Engineers tune roll, pitch and yaw one axis at a time, lock the others, and watch the response on a live plot.",
    ],
    highlights: [
      { label: "Freedom", value: "Roll · pitch · yaw" },
      { label: "Axis locks", value: "Independent" },
      { label: "Use", value: "PID tuning and training" },
    ],
    specs: [
      { label: "Degrees of freedom", value: "3: roll, pitch, yaw" },
      { label: "Axis control", value: "Each axis lockable" },
      { label: "Mounting", value: "Adjustable cradle at centre of gravity" },
      { label: "Airframes", value: "Multirotors of common sizes" },
      { label: "Measurement", value: "Angle and rate on every axis" },
      { label: "Power", value: "Bench supply or flight battery" },
      { label: "Safety", value: "Fully tethered, guarded test volume" },
      { label: "Output", value: "Step-response plots and logs" },
    ],
    features: [
      { title: "Real motors, zero risk", text: "The aircraft runs at flight power without ever being free to leave the rig." },
      { title: "One axis at a time", text: "Lock two axes and tune the third, the way control engineers actually work." },
      { title: "See the response", text: "Angle and rate are plotted live against the command." },
      { title: "Safe to learn on", text: "Students can try gains that would crash a free-flying drone." },
    ],
    telemetry: ["AXIS = ROLL", "STEP = 20 DEG", "OVERSHOOT = 4%", "SETTLE = 0.18 S"],
  },
  {
    slug: "indoor-flight-test",
    code: "GP-12",
    name: "Indoor Flight Test System",
    category: "Flight Test Infrastructure",
    tagline: "A sky you control.",
    summary: "A netted indoor flight volume with motion-capture tracking for repeatable, weather-independent flight testing.",
    overview: [
      "Outdoor testing waits on weather, daylight and airspace. An indoor flight volume does not. Inside the net, cameras track the aircraft to the millimetre, many times a second.",
      "That tracking can stand in for GNSS, feed the autopilot directly, or simply record exactly what the aircraft did, so that every test can be repeated and compared.",
    ],
    highlights: [
      { label: "Tracking", value: "Motion capture" },
      { label: "Enclosure", value: "Safety-netted volume" },
      { label: "Weather", value: "Independent" },
    ],
    specs: [
      { label: "Enclosure", value: "Modular truss with safety netting" },
      { label: "Tracking", value: "Multi-camera optical motion capture" },
      { label: "Accuracy", value: "Millimetre-class position" },
      { label: "Update rate", value: "100+ Hz" },
      { label: "Position feed", value: "Stands in for GNSS indoors" },
      { label: "Ground station", value: "Mission control and live 3D view" },
      { label: "Size", value: "Configured to the site" },
      { label: "Use", value: "Autonomy, swarm and control research" },
    ],
    features: [
      { title: "Repeatable", text: "The same trajectory can be flown a hundred times under identical conditions." },
      { title: "Ground truth", text: "Motion capture records where the aircraft really was, independent of its own sensors." },
      { title: "Safe by design", text: "Netting on every face keeps aircraft in and people out." },
      { title: "Scales to swarms", text: "Several aircraft can be tracked and flown together." },
    ],
    telemetry: ["TRACKED = 1 / 1", "MOCAP = 120 HZ", "ERR = 3 MM", "PATH = FIGURE-8"],
  },
  {
    slug: "motor",
    code: "GP-13",
    name: "Brushless Motor",
    category: "Propulsion",
    tagline: "Thrust you can measure, and trust.",
    summary: "A brushless outrunner built for long-range and interceptor airframes, balanced and characterised on our own thrust bench.",
    overview: [
      "A motor is where electrical power becomes thrust, and where most of it can be wasted. Ours uses curved arc magnets, tight air gaps and high-temperature windings to turn more of the battery into lift.",
      "Every design is run on our own thrust bench across its whole throttle range, so the figures we publish are measured, not estimated.",
    ],
    highlights: [
      { label: "Class", value: "2807" },
      { label: "Input", value: "4S – 6S" },
      { label: "Magnets", value: "Curved arc" },
    ],
    specs: [
      { label: "Type", value: "Brushless outrunner" },
      { label: "Stator", value: "28 × 7 mm, 12 slots" },
      { label: "Poles", value: "14, curved arc magnets" },
      { label: "Velocity constant", value: "1300 KV" },
      { label: "Input voltage", value: "4S – 6S" },
      { label: "Shaft", value: "Hardened, hollow, 5 mm" },
      { label: "Mounting", value: "19 × 19 mm, M3" },
      { label: "Leads", value: "Silicone, 18 AWG" },
    ],
    features: [
      { title: "Measured, not estimated", text: "Thrust, current and efficiency are recorded on our thrust bench for every design." },
      { title: "Runs cool", text: "High-temperature windings and an open bell keep the stator within limits at sustained power." },
      { title: "Balanced", text: "Each rotor is dynamically balanced to keep vibration away from the flight controller." },
      { title: "Matched to our ESC", text: "Timing and protection are tuned with our own ESC." },
    ],
    telemetry: ["RPM = 21,400", "PHASE_I = 28 A", "TEMP = 58 C", "BALANCE = OK"],
  },
  {
    slug: "pdb",
    code: "GP-14",
    name: "Power Distribution Board",
    category: "Power Distribution",
    tagline: "One battery in, clean power everywhere.",
    summary: "A power distribution board that feeds four ESCs at high current and supplies filtered 5 V and 12 V rails to the avionics.",
    overview: [
      "Every electron on the aircraft passes through the power distribution board. It has to carry motor current without heating, and at the same time give the flight controller a rail quiet enough to measure with.",
      "Ours uses thick copper for the high-current path, separate regulators for 5 V and 12 V, and a current sensor so the autopilot always knows what the aircraft is drawing.",
    ],
    highlights: [
      { label: "Input", value: "3S – 8S" },
      { label: "Current", value: "200 A total" },
      { label: "Rails", value: "5 V · 12 V" },
    ],
    specs: [
      { label: "Input", value: "3S – 8S through XT60" },
      { label: "Outputs", value: "4 × ESC" },
      { label: "Continuous current", value: "200 A total" },
      { label: "5 V rail", value: "3 A, filtered" },
      { label: "12 V rail", value: "3 A, filtered" },
      { label: "Sensing", value: "Battery voltage and current" },
      { label: "Copper", value: "Heavy copper power planes" },
      { label: "Mounting", value: "30.5 × 30.5 mm" },
    ],
    features: [
      { title: "Heavy copper", text: "Thick power planes carry motor current with little voltage drop or heating." },
      { title: "Quiet rails", text: "Separate, filtered regulators keep motor noise away from sensors and video." },
      { title: "Knows the load", text: "A current sensor reports consumption to the flight controller in real time." },
      { title: "Stack ready", text: "The standard hole pattern fits under our flight controller and ESC." },
    ],
    telemetry: ["VBAT = 25.1 V", "I_TOTAL = 96 A", "5V = OK", "12V = OK"],
  },
];

export const getProduct = (slug: string) => products.find((p) => p.slug === slug);

export const stackLayers = [
  {
    id: "L5",
    title: "Production",
    items: "Drone Factory",
    text: "The line that turns designs into fielded systems, at volume.",
  },
  {
    id: "L4",
    title: "Effectors",
    items: "Interceptor Drone · Interceptor Missile",
    text: "Two ways to end a threat, commanded from one picture.",
  },
  {
    id: "L3",
    title: "Navigation",
    items: "GPS / GNSS · ELRS",
    text: "Resilient position and heading when signals are contested.",
  },
  {
    id: "L2",
    title: "Control",
    items: "Flight Controller",
    text: "The high-rate brain that flies the airframe.",
  },
  {
    id: "L1",
    title: "Power",
    items: "ESC",
    text: "Precise, protected current to every motor.",
  },
];

export const doctrine = [
  {
    step: "01",
    title: "Detect",
    text: "Radar, RF and optical sensors find the threat and build a track.",
  },
  {
    step: "02",
    title: "Decide",
    text: "Fire control classifies the target and selects drone or missile.",
  },
  {
    step: "03",
    title: "Launch",
    text: "The effector leaves the rail in seconds, guided toward the intercept point.",
  },
  {
    step: "04",
    title: "Intercept",
    text: "The onboard seeker takes over for the terminal phase and closes the engagement.",
  },
];

export const pillars = [
  {
    title: "Designed in-house",
    text: "From the power stage to the seeker, the flight-critical parts are our own designs. We know every component because we chose it.",
  },
  {
    title: "Vertically integrated",
    text: "Electronics, airframes, software and production share one team and one roof, so the system is tuned as a whole.",
  },
  {
    title: "Built to scale",
    text: "A defence that cannot be produced in numbers is a prototype. Manufacturing is treated as a product from day one.",
  },
];

export const imageCredits = [
  "Himalayas from an aircraft: debanutosh (CC0)",
  "Aerial photograph of the Himalayas, Ladakh: Bernard Gagnon (CC BY-SA 4.0)",
  "Leiterbahnen: Smial (Free Art License)",
  "via Wikimedia Commons",
];

/* ------------------------------------------------------------------ */
/* Catalogue                                                           */
/* ------------------------------------------------------------------ */

export type Category = {
  slug: string;
  index: string;
  name: string;
  tagline: string;
  summary: string;
  /** Model shown for this category on the home page (a key in src/three/models). */
  model: string;
  /** "range" lists several products, "single" is one product, "teaser" is not yet announced. */
  kind: "range" | "single" | "teaser";
  products: string[];
  telemetry: string[];
};

/** Software products that have a name but are not launched yet. Nothing beyond the name is public. */
export const softwareProjects = [
  { code: "01", name: "Sena Parvesh" },
  { code: "02", name: "Vedyaseva" },
  { code: "03", name: "Nadi Grid" },
  { code: "04", name: "Bodhiyantra" },
];

export const categories: Category[] = [
  {
    slug: "drones",
    index: "01",
    name: "Drones",
    tagline: "Aircraft built on our own avionics.",
    summary: "Multirotor and fixed-wing VTOL aircraft for surveillance, mapping and delivery, each flown on electronics we design in-house.",
    model: "quadcopter",
    kind: "range",
    products: ["quadcopter", "vtol"],
    telemetry: ["FLEET = READY", "ALT = 62 M", "LINK = 98%", "MODE = LOITER"],
  },
  {
    slug: "core-electronics",
    index: "02",
    name: "Core Electronics",
    tagline: "The boards every drone depends on.",
    summary: "Flight controller, ESC, radio link, GNSS, motors and power distribution: the flight-critical hardware, designed and built by us.",
    model: "flight-controller",
    kind: "range",
    products: ["flight-controller", "esc", "elrs", "gps", "motor", "pdb"],
    telemetry: ["LOOP = 8.0 KHZ", "IMU_A/B = AGREE", "LQ = 100%", "FIX = RTK_FIXED"],
  },
  {
    slug: "counter-drone",
    index: "03",
    name: "Counter-Drone",
    tagline: "Stop the threat before it arrives.",
    summary: "Hard-kill interceptors that find, chase and defeat hostile drones, at a cost that matches the threat.",
    model: "interceptor-drone",
    kind: "range",
    products: ["interceptor-drone", "interceptor-missile"],
    telemetry: ["TRACK_07 = ACQUIRED", "SEEKER = LOCK", "CLOSURE = 86 M/S", "STATE = TERMINAL"],
  },
  {
    slug: "software",
    index: "04",
    name: "Software",
    tagline: "Four products. Coming soon.",
    summary: "Sena Parvesh, Vedyaseva, Nadi Grid and Bodhiyantra: four software products in the build. Details will be shared at launch.",
    model: "software",
    kind: "teaser",
    products: [],
    telemetry: ["SENA_PARVESH = COMING SOON", "VEDYASEVA = COMING SOON", "NADI_GRID = COMING SOON", "BODHIYANTRA = COMING SOON"],
  },
  {
    slug: "drone-factory",
    index: "05",
    name: "Drone Factory",
    tagline: "Deterrence is a production problem.",
    summary: "An integrated production line that takes airframes and avionics from bare board to flight-tested system under one roof.",
    model: "drone-factory",
    kind: "single",
    products: ["drone-factory"],
    telemetry: ["XRAY_SCAN = ACTIVE", "LINE_02 = RUNNING", "CELL_YIELD = 99.2%", "QA = PASS"],
  },
  {
    slug: "test-equipment",
    index: "06",
    name: "Drone Testing Equipment",
    tagline: "Prove it on the ground first.",
    summary: "Benches, rigs and an indoor flight volume for measuring propulsion, tuning control and flight-testing in any weather.",
    model: "thrust-bench",
    kind: "range",
    products: ["thrust-bench", "test-rig", "indoor-flight-test"],
    telemetry: ["THRUST = 2.48 KGF", "RPM = 8,420", "AXIS = ROLL", "MOCAP = 120 HZ"],
  },
];

export const getCategory = (slug: string) => categories.find((c) => c.slug === slug);
export const categoryOf = (productSlug: string) => categories.find((c) => c.products.includes(productSlug));
export const productsOf = (c: Category) => c.products.map((s) => getProduct(s)).filter((p): p is Product => Boolean(p));

/** Canonical URL for a product. A single-product category is its own product page. */
export function productHref(productSlug: string) {
  const c = categoryOf(productSlug);
  if (!c) return "/products";
  return c.kind === "single" ? `/products/${c.slug}` : `/products/${c.slug}/${productSlug}`;
}

/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */

/**
 * Incubation is taken off the public site for now: the menu entry, the home-page strip, the /incubation page
 * (its address sends visitors to About) and its sitemap entry. Set to true to bring all of it back. The admin's
 * "Incubated at" list keeps working. next.config.ts reads this too, so keep this file free of imports.
 */
export const showIncubation = false;

export const companyLinks = [
  { label: "About Us", href: "/about", note: "Who we are and how we build" },
  { label: "Our Team", href: "/team", note: "The people behind the systems" },
  ...(showIncubation ? [{ label: "Incubation", href: "/incubation", note: "Where the company was incubated" }] : []),
  // `disabled` shows the entry in the menus without a link, until its page is ready.
  { label: "Partners & Associates", href: "/partners", note: "Organisations we work with", disabled: true },
  { label: "Our Customers", href: "/customers", note: "Who we build for", disabled: true },
];

/* ------------------------------------------------------------------ */
/* Customers                                                           */
/* ------------------------------------------------------------------ */

/**
 * Sectors we build for. No customer names are listed here: add real names and
 * logos only once each customer has agreed to be shown.
 */
export const customerSectors = [
  { title: "Defence forces", text: "Counter-drone effectors and unmanned aircraft for units that have to protect people and assets." },
  { title: "Homeland security", text: "Surveillance aircraft and drone defence for borders, perimeters and public events." },
  { title: "Critical infrastructure", text: "Protection for energy, transport and industrial sites against unauthorised drones." },
  { title: "Drone manufacturers", text: "Flight controllers, ESCs, radio links and GNSS for other makers' airframes." },
  { title: "Research and academia", text: "Thrust benches, test rigs and indoor flight systems for laboratories and teaching." },
];
