// Which model classes become spoken things. Generated once from the class lists
// of D-FINE (Objects365) and EfficientViT-Seg (ADE20K), then edited by hand.

/** Objects365 class id -> thing key in i18n "things". Ids not listed are never spoken. */
export const OBJECTS365 = {"1": "person", "2": "shoes", "3": "chair", "4": "shoes", "5": "hat", "6": "car", "7": "lamp", "8": "glasses", "9": "bottle", "10": "table", "11": "cup", "12": "pole", "13": "cabinet", "14": "bag", "16": "plate", "17": "picture", "19": "book", "21": "box", "23": "shoes", "25": "bench", "26": "plant", "27": "bowl", "29": "pillow", "30": "shoes", "35": "car", "36": "wine_glass", "38": "screen", "39": "backpack", "40": "umbrella", "41": "traffic_light", "43": "watch", "45": "trash", "46": "shoes", "47": "bicycle", "48": "chair", "50": "car", "51": "couch", "52": "shoes", "55": "pen", "56": "bus", "58": "shoes", "59": "motorcycle", "62": "phone", "63": "bread", "66": "truck", "67": "cone", "70": "towel", "74": "laptop", "76": "bed", "77": "faucet", "80": "mirror", "81": "outlet", "82": "sink", "83": "apple", "85": "knife", "88": "car", "89": "fork", "90": "sign", "93": "dog", "94": "spoon", "95": "clock", "96": "pot", "99": "table", "105": "orange", "107": "keyboard", "111": "fan", "113": "banana", "116": "mouse", "117": "train", "121": "suitcase", "122": "table", "123": "kettle", "124": "phone", "127": "car", "128": "sign", "130": "scooter", "131": "stroller", "133": "remote", "134": "fridge", "135": "oven", "140": "cat", "150": "stove", "154": "toilet", "164": "microwave", "168": "table", "169": "table", "170": "scissors", "171": "pen", "173": "ladder", "177": "hydrant", "189": "truck", "192": "bathtub", "193": "wheelchair", "195": "bag", "200": "truck", "210": "kettle", "221": "washer", "227": "toothbrush", "239": "wallet", "252": "key", "268": "sign", "269": "stove", "306": "sign"};

/** ADE20K class id -> role used by the scene logic. */
export const ADE = {
  0: 'wall', 3: 'floor', 6: 'ground', 8: 'window', 11: 'ground', 13: 'ground', 14: 'door', 28: 'floor',
  43: 'sign', 46: 'ground', 52: 'ground', 53: 'stairs', 58: 'door', 59: 'stairs', 93: 'pole', 96: 'escalator', 121: 'stairs',
};

/** Typical real heights in metres; used to estimate distance from apparent size. */
export const HEIGHTS = {"person": 1.65, "door": 2.0, "chair": 0.9, "couch": 0.85, "bench": 0.85, "cup": 0.1, "wine_glass": 0.2, "bottle": 0.25, "kettle": 0.23, "backpack": 0.45, "suitcase": 0.6, "trash": 0.6, "toilet": 0.75, "fridge": 1.7, "microwave": 0.3, "washer": 0.85, "car": 1.5, "truck": 3.0, "bus": 3.0, "motorcycle": 1.2, "bicycle": 1.05, "scooter": 1.1, "cone": 0.6, "hydrant": 0.8, "stroller": 1.0, "wheelchair": 0.9, "dog": 0.5, "cat": 0.28};

/** Things offered in Find mode, most useful first. */
export const FINDABLE = ['door', 'chair', 'cup', 'key', 'stairs', 'phone', 'person', 'table', 'bottle', 'bag',
  'glasses', 'wallet', 'remote', 'couch', 'bed', 'toilet', 'sink', 'trash', 'fridge', 'door_handle', 'shoes',
  'book', 'laptop', 'outlet', 'umbrella', 'backpack', 'suitcase', 'knife', 'fork', 'spoon', 'plate', 'bowl',
  'scissors', 'towel', 'clock', 'dog', 'bench', 'bus'];
