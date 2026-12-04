
const ROOM_TYPES = [
    {
        type: "Empty",
        symbol: ".",
        description: "An empty room with nothing of interest."
    },
    {
        type: "Treasure",
        symbol: "T",
        description: "A room containing a hidden treasure."
    },
    {
        type: "Monster",
        symbol: "M",
        description: "A dangerous creature occupies this room."
    },
    {
        type: "Trap",
        symbol: "X",
        description: "A trap has been placed somewhere in this room."
    },
    {
        type: "Boss",
        symbol: "B",
        description: "A powerful enemy guards this room."
    }
];

function createRoom(x, y, width, height, id) {
    return {
        id,
        x,
        y,
        width,
        height,
        type: "Empty",
        description: "An empty room with nothing of interest."
    };
}

function assignRoomType(room, isLastRoom = false) {
    if (isLastRoom) {
        room.type = "Boss";
        room.description = ROOM_TYPES.find(
            type => type.type === "Boss"
        ).description;
        return room;
    }

    const availableTypes = ROOM_TYPES.filter(
        type => type.type !== "Boss"
    );

    const selectedType =
        availableTypes[Math.floor(Math.random() * availableTypes.length)];

    room.type = selectedType.type;
    room.description = selectedType.description;

    return room;
}

module.exports = {
    createRoom,
    assignRoomType
};
