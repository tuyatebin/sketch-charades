"""Word lists for Sketch Charades, grouped by theme and difficulty.

All words are lowercase; the client displays them in uppercase.
Add or remove words freely - the server reads these lists at startup.
"""

GENERAL_EASY = """
apple banana cat dog house tree sun moon star car bus train boat fish bird
flower book chair table bed door window clock shoe hat ball cake pizza egg
cup spoon key phone umbrella rain cloud snowman heart smile eye hand foot
nose ear tooth baby king queen ghost rocket airplane bicycle bridge mountain
river beach island fire candle lamp guitar drum bell kite balloon gift cookie
bread cheese carrot corn grapes lemon snake frog duck pig cow horse sheep
lion elephant monkey rabbit turtle butterfly spider bee ant snail whale shark
octopus glasses socks ladder hammer scissors pencil backpack tent camera
television ring crown sword flag map anchor mushroom cactus rainbow lightning
volcano igloo castle
""".split() + ["ice cream", "hot dog", "teddy bear", "light bulb", "traffic light"]

GENERAL_MEDIUM = """
skateboard waterfall lighthouse scarecrow treasure pirate mermaid dragon
unicorn wizard vampire astronaut firefighter dentist chef detective cowboy
ninja clown juggler campfire fireworks tornado earthquake sunrise eclipse
desert jungle cave farm zoo circus museum library hospital airport playground
elevator escalator toaster microwave refrigerator toothbrush haircut sunburn
headache sneeze snore yawn wink handshake hug wedding birthday picnic barbecue
popcorn spaghetti hamburger sushi pancake milkshake lollipop bubble parachute
submarine helicopter tractor ambulance limousine surfboard snowboard
trampoline puzzle chess bowling karate fishing camping hiking penguin kangaroo
giraffe flamingo peacock jellyfish seahorse hedgehog squirrel chameleon
dinosaur mosquito cobweb beehive footprint shadow mirror hourglass compass
binoculars necklace wallet suitcase passport newspaper mailbox doorbell
chimney fence wheelbarrow scarf mittens raincoat tattoo moustache ponytail
skeleton zombie alien
""".split() + [
    "swimming pool", "roller coaster", "ferris wheel", "parking lot",
    "gas station", "shopping cart", "vending machine", "washing machine",
    "vacuum cleaner", "high five", "chewing gum", "hot air balloon",
    "hula hoop", "bird nest", "bow tie", "garden hose", "flip flops",
    "flying saucer", "treasure map", "birthday cake",
]

GENERAL_HARD = """
procrastination gravity nightmare jealousy sarcasm karma evolution democracy
inflation deadline overtime brainstorm daydream sleepwalking homesick mirage
echo avalanche quicksand tsunami aurora photosynthesis hibernation camouflage
migration recycling pollution blackout password spam influencer podcast
cliffhanger spoiler bookworm marathon tightrope ventriloquist hypnosis
acupuncture archaeologist lumberjack lifeguard bodyguard babysitter pickpocket
hitchhiker sleepover housewarming honeymoon graduation roundabout carpool
shortcut
""".split() + [
    "traffic jam", "stage fright", "jet lag", "time travel", "black hole",
    "parallel universe", "optical illusion", "food chain", "global warming",
    "midlife crisis", "identity theft", "social media", "selfie stick",
    "viral video", "bucket list", "plot twist", "poker face", "cold feet",
    "couch potato", "piece of cake", "break a leg", "night owl", "early bird",
    "wild goose chase", "elephant in the room", "needle in a haystack",
    "tip of the iceberg", "raining cats and dogs", "silver lining",
    "domino effect", "butterfly effect", "chain reaction", "tug of war",
    "hide and seek", "musical chairs", "treasure hunt", "obstacle course",
    "time capsule", "fortune teller", "crystal ball", "haunted house",
    "ghost town", "lost and found", "speed bump", "blind spot", "road trip",
    "dead end", "comfort zone", "brain freeze", "writers block",
]

ENGINEERING_EASY = """
battery wire resistor switch robot magnet antenna laptop plug fuse motor gear
speaker microphone chip bulb circuit remote cable fan wrench screwdriver
hammer bridge rocket satellite laser keyboard mouse camera headphones drone
charger socket radio telescope microscope thermometer calculator clock engine
wheel pulley lever spring bolt nut screw pipe crane helmet ruler compass
drill saw pliers tower turbine windmill dam generator flashlight printer
router server joystick spark screen button pixel pump valve ladder tape glue
goggles gloves toolbox blueprint
""".split() + [
    "led", "wifi", "usb", "solar panel", "light bulb", "power plant",
    "hard hat", "smoke detector", "measuring tape", "traffic light",
    "power button", "phone charger", "electric car", "lab coat",
]

ENGINEERING_MEDIUM = """
capacitor transistor diode inductor transformer oscilloscope multimeter
breadboard relay amplifier sensor wafer silicon voltage current ground
voltmeter potentiometer thermostat microcontroller piston bearing ohm
frequency signal noise filter radar sonar touchscreen barcode bluetooth
firmware binary solder tweezers electromagnet solenoid servo encoder
speedometer substation semiconductor electron schematic datasheet prototype
calibration insulator conductor ammeter buzzer thermistor photoresistor
heatsink cleanroom nanometer gigahertz kilowatt joule tolerance torque
hydraulics pneumatics gearbox flywheel crankshaft soldering welding
""".split() + [
    "soldering iron", "circuit board", "heat sink", "clean room", "logic gate",
    "sine wave", "square wave", "short circuit", "open circuit",
    "power supply", "robot arm", "conveyor belt", "wind tunnel",
    "fiber optic", "hard drive", "memory card", "fuse box", "jumper wire",
    "test probe", "bunny suit", "clock signal", "stepper motor",
    "strain gauge", "power line", "circuit breaker", "extension cord",
    "static electricity", "magnifying glass", "ic package", "3d printer",
    "ohms law", "series circuit", "parallel circuit", "alternating current",
    "direct current", "ground wire", "duct tape", "safety glasses",
    "assembly line", "laser cutter", "cooling fan", "motherboard slot",
    "silicon wafer", "wire stripper", "heat shrink", "coaxial cable",
]

ENGINEERING_HARD = """
mosfet photolithography doping etching comparator crosstalk finfet
oscillator multiplexer fpga thermocouple accelerometer gyroscope photodiode
optocoupler superconductor piezoelectric jitter overshoot ringing aliasing
quantization netlist layout reticle epitaxy ingot encapsulation waveguide
impedance hysteresis rectifier inverter demodulator microelectromechanical
metastability electromigration passivation metallization planarization
""".split() + [
    "op amp", "bond wire", "lead frame", "wire bonding", "flip chip",
    "ball grid array", "band gap", "pn junction", "zener diode",
    "schottky diode", "phase locked loop", "analog to digital converter",
    "voltage regulator", "buck converter", "boost converter", "h bridge",
    "wheatstone bridge", "feedback loop", "bode plot", "eye diagram",
    "parasitic capacitance", "latch up", "electrostatic discharge",
    "moores law", "probe card", "burn in", "wafer dicing", "test socket",
    "load board", "thermal runaway", "ground loop", "impedance matching",
    "smith chart", "antenna array", "pulse width modulation",
    "nyquist frequency", "crystal oscillator", "ring oscillator",
    "shift register", "state machine", "pull up resistor", "voltage divider",
    "low pass filter", "high pass filter", "differential pair",
    "current mirror", "bandgap reference", "charge pump", "faraday cage",
    "hall effect", "depletion region", "kirchhoffs law", "daisy chain",
    "serial port", "bit error", "rise time", "decoupling capacitor",
    "solder mask", "reflow oven", "pick and place", "tape out",
    "ion implantation", "chemical vapor deposition", "wire pull test",
    "xray inspection", "curve tracer", "spectrum analyzer",
    "signal generator", "logic analyzer", "automatic test equipment",
    "flip flop", "clock tree", "power amplifier", "noise floor",
    "signal to noise ratio", "gate oxide", "die attach", "known good die",
    "wafer probe", "yield loss", "design rule check", "floating gate",
    "leakage current", "threshold voltage", "duty cycle", "dead time",
    "snubber circuit", "gate driver", "isolation barrier", "data converter",
]


def _dedupe(words):
    return sorted(set(w.strip().lower() for w in words if w.strip()))


WORDS = {
    "general": {
        "easy": _dedupe(GENERAL_EASY),
        "medium": _dedupe(GENERAL_MEDIUM),
        "hard": _dedupe(GENERAL_HARD),
    },
    "engineering": {
        "easy": _dedupe(ENGINEERING_EASY),
        "medium": _dedupe(ENGINEERING_MEDIUM),
        "hard": _dedupe(ENGINEERING_HARD),
    },
}
