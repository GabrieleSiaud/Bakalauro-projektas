
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useNaudotojas } from "../hooks/useNaudotojas.tsx";
import "../styles/App.css";
import "../styles/read.css";

interface TheoryItem {
    id: number;
    dalykas: string;
    pavadinimas: string;
    turinys: string;
    vardas: string;
    pavarde: string;
}

function Theory() {
    const { id } = useParams();
    const navigate = useNavigate();

    const { naudotojas, kraunama } = useNaudotojas();

    const [teorija, setTeorija] = useState<TheoryItem | null>(null);
    const [turinysKraunamas, setTurinysKraunamas] = useState(true);
    const [klaida, setKlaida] = useState("");
    const [zymima, setZymima] = useState(false);

    // Gaunama pasirinkta teorija.
    useEffect(() => {
        const gautiTeorija = async () => {
            try {
                const response = await fetch("/api/theories", {
                    method: "GET",
                    credentials: "include",
                });

                if (!response.ok) {
                    throw new Error(`Serverio klaida: ${response.status}`);
                }

                const data: TheoryItem[] = await response.json();

                const pasirinkta = data.find(
                    (item) => item.id === Number(id)
                );

                if (!pasirinkta) {
                    throw new Error("Teorinė medžiaga nerasta.");
                }

                setTeorija(pasirinkta);
            } catch (error) {
                console.error("TEORIJOS GAVIMO KLAIDA:", error);

                setKlaida(
                    error instanceof Error
                        ? error.message
                        : "Nepavyko užkrauti teorinės medžiagos."
                );
            } finally {
                setTurinysKraunamas(false);
            }
        };

        if (naudotojas && id) {
            gautiTeorija();
        }
    }, [naudotojas, id]);

    // Pažymima, kad teorija perskaityta.
    const pazymetiTeorijaPerskaityta = async () => {
        if (!teorija || zymima) return;

        setZymima(true);
        setKlaida("");

        try {
            const response = await fetch(
                `/api/theories/${teorija.id}/read`,
                {
                    method: "POST",
                    credentials: "include",
                }
            );

            if (!response.ok) {
                throw new Error(`Serverio klaida: ${response.status}`);
            }

            // Grįžtama į teorinės medžiagos sąrašą.
            navigate("/theoryRead");
        } catch (error) {
            console.error("TEORIJOS PERŽIŪROS KLAIDA:", error);

            setKlaida(
                error instanceof Error
                    ? error.message
                    : "Nepavyko pažymėti teorijos kaip perskaitytos."
            );

            setZymima(false);
        }
    };

    const griztiPrieTestu = () => {
        navigate(-1);
    };

    if (kraunama || !naudotojas) {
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

                    <Link
                        to="/theoryRead"
                        className="menu-link"
                        style={{ fontWeight: "bold", color: "#8E3EE6" }}
                    >
                        Teorinė medžiaga
                    </Link>

                    <Link to="/testRead" className="menu-link">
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
                    {turinysKraunamas ? (
                        <p>Įkeliama teorinė medžiaga...</p>
                    ) : klaida && !teorija ? (
                        <p className="theory-error">{klaida}</p>
                    ) : teorija ? (
                        <div className="theory-full">

                            <button
                                className="theory-back"
                                onClick={griztiPrieTestu}
                            >
                                ← Atgal
                            </button>

                            <h1 className="read-title">
                                {teorija.pavadinimas}
                            </h1>

                            <p className="theory-author">
                                Dalykas: {teorija.dalykas}
                            </p>

                            <p className="theory-author">
                                Mokytojas: {teorija.vardas}{" "}
                                {teorija.pavarde}
                            </p>

                            <div className="theory-content theory-reading-content">
                                {teorija.turinys}
                            </div>

                            {klaida && (
                                <p className="theory-error">{klaida}</p>
                            )}

                            <div className="theory-complete">
                                <button
                                    className="theory-filter-button active"
                                    onClick={pazymetiTeorijaPerskaityta}
                                    disabled={zymima}
                                >
                                    {zymima
                                        ? "Registruojama..."
                                        : "Pažymėti kaip perskaitytą ✓"}
                                </button>
                            </div>
                        </div>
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

export default Theory;
