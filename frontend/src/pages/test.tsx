
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useNaudotojas } from "../hooks/useNaudotojas.tsx";
import "../styles/App.css";
import "../styles/read.css";

interface Testas {
    id: number;
    dalykas: string;
    pavadinimas: string;
    aprasymas: string;
    vardas: string;
    pavarde: string;
}

interface Klausimas {
    id: number;
    klausimas: string;
    avariantas: string;
    bvariantas: string;
    cvariantas: string;
    dvariantas: string;
    taskai: number;
}

interface Rezultatas {
    surinkti_taskai: number;
    max_taskai: number;
    statusas: string;
}

function Test() {
    const { id } = useParams();
    const navigate = useNavigate();

    const { naudotojas, kraunama: profilioKraunama } = useNaudotojas();

    const [testas, setTestas] = useState<Testas | null>(null);
    const [klausimai, setKlausimai] = useState<Klausimas[]>([]);
    const [atsakymai, setAtsakymai] = useState<Record<number, string>>({});

    const [rezultatas, setRezultatas] = useState<Rezultatas | null>(null);

    const [kraunama, setKraunama] = useState(true);
    const [pateikiama, setPateikiama] = useState(false);
    const [klaida, setKlaida] = useState("");

    // Gaunamas pasirinktas testas ir jo klausimai.

    useEffect(() => {
        const gautiTesta = async () => {
            try {
                setKraunama(true);
                setKlaida("");

                // 1. Gaunamas visų testų sąrašas.
                const testuResponse = await fetch("/api/tests", {
                    method: "GET",
                    credentials: "include",
                });

                if (!testuResponse.ok) {
                    throw new Error("Nepavyko gauti testų sąrašo.");
                }

                const testuDuomenys: Testas[] =
                    await testuResponse.json();

                // 2. Surandamas pasirinktas testas pagal ID.
                const pasirinktas = testuDuomenys.find(
                    (item) => item.id === Number(id)
                );

                if (!pasirinktas) {
                    throw new Error("Testas nerastas.");
                }

                // 3. Išsaugoma testo informacija.
                setTestas(pasirinktas);

                // 4. Gaunami pasirinkto testo klausimai.
                const klausimuResponse = await fetch(
                    `/api/tests/${id}`,
                    {
                        method: "GET",
                        credentials: "include",
                    }
                );

                if (!klausimuResponse.ok) {
                    throw new Error("Nepavyko gauti testo klausimų.");
                }

                const klausimuDuomenys = await klausimuResponse.json();

                setKlausimai(klausimuDuomenys.klausimai || []);

            } catch (error) {
                console.error("TESTO GAVIMO KLAIDA:", error);

                setKlaida(
                    error instanceof Error
                        ? error.message
                        : "Nepavyko užkrauti testo."
                );
            } finally {
                setKraunama(false);
            }
        };

        if (naudotojas && id) {
            gautiTesta();
        }
    }, [naudotojas, id]);


    // Pasirenkamas atsakymo variantas.
    const pasirinktiAtsakyma = (
        klausimoId: number,
        variantas: string
    ) => {
        setAtsakymai((ankstesni) => ({
            ...ankstesni,
            [klausimoId]: variantas,
        }));
    };

    // Pateikiami testo atsakymai.
    const pateiktiTesta = async () => {
        if (!testas || pateikiama) return;

        if (Object.keys(atsakymai).length !== klausimai.length) {
            setKlaida("Atsakykite į visus klausimus prieš pateikdami testą.");
            return;
        }

        setPateikiama(true);
        setKlaida("");

        try {
            const response = await fetch(
                `/api/tests/${testas.id}/submit`,
                {
                    method: "POST",
                    credentials: "include",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        atsakymai: Object.entries(atsakymai).map(
                            ([klausimoId, variantas]) => ({
                                klausimo_id: Number(klausimoId),
                                variantas,
                            })
                        ),
                    }),
                }
            );

            if (!response.ok) {
                throw new Error("Nepavyko pateikti testo.");
            }

            const data: Rezultatas = await response.json();
            setRezultatas(data);
        } catch (error) {
            console.error("TESTO PATEIKIMO KLAIDA:", error);

            setKlaida(
                error instanceof Error
                    ? error.message
                    : "Įvyko klaida pateikiant testą."
            );
        } finally {
            setPateikiama(false);
        }
    };

    // Grįžtama į testų sąrašą.
    const griztiPrieTestu = () => {
        navigate("/testRead");
    };

    if (profilioKraunama || !naudotojas) {
        return <p>Įkeliama profilio informacija...</p>;
    }

    return (
        <>
            <header className="header">
                <Link to="/" className="logo">
                    Šaltinis<span>.</span>
                </Link>

                <p className="greetings">
                    Sveiki sugrįžę, {naudotojas.vardas}!
                </p>
            </header>

            <main className="dashboard">
                <aside className="side-menu">
                    <Link to="/student" className="menu-link">
                        Pagrindinis
                    </Link>

                    <Link to="/theoryRead" className="menu-link">
                        Teorinė medžiaga
                    </Link>

                    <Link
                        to="/testRead"
                        className="menu-link"
                        style={{ fontWeight: "bold", color: "#8E3EE6" }}
                    >
                        Testai
                    </Link>

                    <Link to="/progress" className="menu-link">
                        Pažangos stebėjimas
                    </Link>

                    <Link to="/search" className="menu-link">
                        Mokytojai
                    </Link>

                    <Link to="/profile" className="menu-link">
                        Profilis
                    </Link>

                    <Link to="/" className="menu-link logout">
                        Atsijungti
                    </Link>
                </aside>

                <section className="theory-container">
                    {kraunama ? (
                        <p>Įkeliamas testas...</p>
                    ) : klaida && !testas ? (
                        <p className="theory-error">{klaida}</p>
                    ) : testas ? (
                        <>
                            <button
                                className="theory-back"
                                onClick={griztiPrieTestu}
                            >
                                ← Grįžti prie testų
                            </button>

                            <h1 className="read-title">
                                {testas.pavadinimas}
                            </h1>

                            <p className="theory-author">
                                Dalykas: {testas.dalykas}
                            </p>

                            <p className="theory-author">
                                Mokytojas: {testas.vardas}{" "}
                                {testas.pavarde}
                            </p>

                            {klaida && (
                                <p className="theory-error">{klaida}</p>
                            )}

                            {rezultatas ? (
                                // Testo rezultatas.
                                <div className="theory-content">
                                    <h2>Testas atliktas!</h2>

                                    <h3>
                                        Surinkote: {rezultatas.surinkti_taskai}{" "}
                                        iš {rezultatas.max_taskai} taškų
                                    </h3>

                                    <p>
                                        Rezultatas:{" "}
                                        {rezultatas.max_taskai > 0
                                            ? Math.round(
                                                (rezultatas.surinkti_taskai /
                                                    rezultatas.max_taskai) *
                                                100
                                            )
                                            : 0}
                                        %
                                    </p>

                                    <p>
                                        Statusas: {rezultatas.statusas}
                                    </p>

                                    <button
                                        className="theory-filter-button active"
                                        onClick={griztiPrieTestu}
                                    >
                                        Grįžti prie testų
                                    </button>
                                </div>
                            ) : klausimai.length === 0 ? (
                                <p>Šis testas neturi klausimų.</p>
                            ) : (
                                <>
                                    <div className="test-instructions">
                                        <p>
                                            Pasirinkite vieną teisingą atsakymą
                                            prie kiekvieno klausimo.
                                        </p>
                                    </div>

                                    {klausimai.map((klausimas, index) => (
                                        <div
                                            className="test-question"
                                            key={klausimas.id}
                                        >
                                            <h3>
                                                {index + 1}.{" "}
                                                {klausimas.klausimas}
                                            </h3>

                                            <div className="test-answer">
                                                {[
                                                    {
                                                        raide: "A",
                                                        tekstas: klausimas.avariantas,
                                                    },
                                                    {
                                                        raide: "B",
                                                        tekstas: klausimas.bvariantas,
                                                    },
                                                    {
                                                        raide: "C",
                                                        tekstas: klausimas.cvariantas,
                                                    },
                                                    {
                                                        raide: "D",
                                                        tekstas: klausimas.dvariantas,
                                                    },
                                                ].map((variantas) => (
                                                    <label
                                                        key={variantas.raide}
                                                    >
                                                        <input
                                                            type="radio"
                                                            name={`klausimas-${klausimas.id}`}
                                                            value={variantas.raide}
                                                            checked={
                                                                atsakymai[
                                                                    klausimas.id
                                                                    ] === variantas.raide
                                                            }
                                                            onChange={() =>
                                                                pasirinktiAtsakyma(
                                                                    klausimas.id,
                                                                    variantas.raide
                                                                )
                                                            }
                                                        />

                                                        {variantas.raide}.{" "}
                                                        {variantas.tekstas}
                                                    </label>
                                                ))}
                                            </div>

                                            <p className="theory-author">
                                                Taškai: {klausimas.taskai}
                                            </p>
                                        </div>
                                    ))}

                                    <button
                                        className="theory-filter-button active"
                                        onClick={pateiktiTesta}
                                        disabled={pateikiama}
                                    >
                                        {pateikiama
                                            ? "Pateikiama..."
                                            : "Pateikti testą"}
                                    </button>
                                </>
                            )}
                        </>
                    ) : null}
                </section>
            </main>

            <footer className="footer">
                <Link to="/" className="logo">
                    Šaltinis<span>.</span>
                </Link>

                <p>© 2026 Šaltinis. Mokykis ir siek daugiau.</p>
            </footer>
        </>
    );
}

export default Test;
