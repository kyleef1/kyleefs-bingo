function shuffle(array) {
    const result = [...array];

    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
}

function generateDifficultyLayout() {
    const high = shuffle([0, 1, 2, 3, 4]);
    const low = shuffle([0, 1, 2, 3, 4]);

    const layout = [];

    for (let y = 0; y < 5; y++) {
        for (let x = 0; x < 5; x++) {
            const difficulty =
                5 * high[(x + 3 * y) % 5] +
                low[(3 * x + y) % 5] + 1;

            layout.push(difficulty);
        }
    }

    return layout;
}

function sharesLine(a, b) {
    const rowA = Math.floor(a / 5);
    const colA = a % 5;

    const rowB = Math.floor(b / 5);
    const colB = b % 5;

    return (
        rowA === rowB ||
        colA === colB ||
        (rowA === colA && rowB === colB) ||
        (rowA + colA === 4 && rowB + colB === 4)
    );
}

function calculateSynergy(goal, index, board) {
    let score = 0;

    const typesA = goal.types || [];

    for (let i = 0; i < board.length; i++) {
        if (!sharesLine(index, i)) {
            continue;
        }

        const typesB = board[i].types || [];

        typesA.forEach((typeA, a) => {
            typesB.forEach((typeB, b) => {
                if (typeA === typeB) {
                    score++;

                    if (a === 0) score++;
                    if (b === 0) score++;
                }
            });
        });
    }

    return score;
}

function generateBoard(game) {
    const tiers = Array.from({ length: 25 }, (_, i) =>
        game.goals.filter(goal => goal.difficulty === i + 1)
    );

    const supportsBalanced = tiers.every(tier => tier.length > 0);

    if (supportsBalanced) {
        const layout = generateDifficultyLayout();

        const board = [];
        let totalSynergy = 0;

        layout.forEach((difficulty, index) => {
            const candidates = shuffle(tiers[difficulty - 1]);

            let bestGoal = candidates[0];
            let bestScore = Infinity;

            for (const candidate of candidates) {
                const score = calculateSynergy(
                    candidate,
                    index,
                    board
                );

                if (score < bestScore) {
                    bestGoal = candidate;
                    bestScore = score;
                }

                if (score === 0) {
                    break;
                }
            }

            board.push(bestGoal);
            totalSynergy += bestScore;
        });

        console.log("Total board synergy:", totalSynergy);

        console.log("Balanced board generated:", game.name);

        console.table(
            Array.from({ length: 5 }, (_, i) =>
                layout.slice(i * 5, i * 5 + 5)
            )
        );

        return board.map(goal => goal.name);
    }

    // Fallback for incomplete goal pools
    const goals = [...new Set(game.goals.map(goal => goal.name))];

    let number = 1;

    while (goals.length < 25) {
        const placeholder = `Test Goal ${number++}`;

        if (!goals.includes(placeholder)) {
            goals.push(placeholder);
        }
    }

    console.log("Random board generated:", game.name);

    return shuffle(goals).slice(0, 25);
}

module.exports = { generateBoard };