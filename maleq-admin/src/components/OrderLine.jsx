export default function OrderLine({ status }) {
    // Map status string to index:
    // 0 = New / Pending
    // 1 = Cooking / Preparing
    // 2 = Ready
    // 3 = Served / Completed
    let stage = 0;
    const s = String(status || '').toLowerCase();
    if (s === 'preparing' || s === 'cooking') stage = 1;
    else if (s === 'ready') stage = 2;
    else if (s === 'completed' || s === 'served') stage = 3;

    const ST = ['New', 'Cooking', 'Ready', 'Served'];

    return (
        <div className="ln" aria-label={`Stage: ${ST[stage]}`}>
            {ST.map((label, idx) => (
                <i
                    key={label}
                    className={`${idx <= stage ? 'on' : ''} ${idx === stage ? 'cur' : ''}`}
                >
                    <b />
                    <span>{label}</span>
                </i>
            ))}
        </div>
    );
}

