
import { useEffect, useState } from "react";
import { useNaudotojas } from "../hooks/useNaudotojas.tsx";
import "../styles/App.css";
import "../styles/progress.css";
import {Link} from "react-router-dom";

interface DalykoPazanga {
    dalykas: string;
    atliktiTestai: number;
    vidurkis: number;
    perskaitytaTeorija: number;
    visaTeorija: number;
}

interface PaskutinisTestas {
    id: number;
    pavadinimas: string;
    dalykas: string;
    surinktiTaskai: number;
    maxTaskai: number;
    procentai: number;
    statusas: string;
    data: string;
}

interface ProgressData {
    atliktiTestai: number;
    islaikytiTestai: number;
    neislaikytiTestai: number;
    perskaitytaTeorija: number;
    visaTeorija: number;
    vidurkis: number;
    geriausiasRezultatas: number;
    teisingiAtsakymai: number;
    neteisingiAtsakymai: number;
    dalykai: DalykoPazanga[];
    paskutiniaiTestai: PaskutinisTestas[];
}

function Progress() {
    const { naudotojas, kraunama } = useNaudotojas();

    const [statistika, setStatistika] = useState<ProgressData | null>(null);
    const [loading, setLoading] = useState(true);
    const [klaida, setKlaida] = useState("");

    useEffect(() => {
        if (!naudotojas) return;

        const gautiStatistika = async () => {
            try {
                setLoading(true);

                const response = await fetch("/api/progress", {
                    credentials: "include",
                });

                if (!response.ok) {
                    throw new Error("Nepavyko gauti mokymosi statistikos.");
                }

                const data = await response.json();
                setStatistika(data);
            } catch (error) {
                setKlaida(
                    error instanceof Error
                        ? error.message
                        : "Įvyko netikėta klaida."
                );
            } finally {
                setLoading(false);
            }
        };

        gautiStatistika();
    }, [naudotojas]);

    if (kraunama || loading) {
        return <p className="progress-loading">Kraunama statistika...</p>;
    }

    if (!naudotojas) {
        return <p>Norėdami matyti pažangą, prisijunkite.</p>;
    }

    if (klaida || !statistika) {
        return <p className="progress-error">
            {klaida || "Statistika nerasta."}
        </p>;
    }

    const teorijosProcentai =
        statistika.visaTeorija > 0
            ? Math.round(
                statistika.perskaitytaTeorija /
                statistika.visaTeorija * 100
            )
            : 0;

    const islaikymoProcentai =
        statistika.atliktiTestai > 0
            ? Math.round(
                statistika.islaikytiTestai /
                statistika.atliktiTestai * 100
            )
            : 0;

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

                <Link to="/testRead" className="menu-link">
                    Testai
                </Link>

                <Link to="/progress" className="menu-link" style={{ fontWeight: "bold", color: "#8E3EE6" }}>
                    Pažangos stebėjimas
                </Link>

                <Link to="/profile" className="menu-link">
                    Profilis
                </Link>

                <Link to="/" className="menu-link logout">
                    Atsijungti
                </Link>
            </aside>
            <div className="progress-page">
                <div className="progress-stats">

                    <div className="progress-card">
                        <img src="search.png" className="card-photo" alt="Testas"></img>
                        <p>Atlikti testai</p>
                        <h2>{statistika.atliktiTestai}</h2>
                        <small>Visi atlikti bandymai</small>
                    </div>

                    <div className="progress-card">
                        <img src="books.png" className="card-photo" alt="Knygos"></img>
                        <p>Perskaityta teorija</p>
                        <h2>{statistika.perskaitytaTeorija}</h2>
                        <small>
                            Iš {statistika.visaTeorija} teorijos medžiagų
                        </small>
                    </div>

                    <div className="progress-card">
                        <img src="histogram.png" className="card-photo" alt="Statistika"></img>
                        <p>Testų vidurkis</p>
                        <h2>{statistika.vidurkis}%</h2>
                        <small>Vidutinis surinktų taškų procentas</small>
                    </div>

                    <div className="progress-card">
                        <img src="success.png" className="card-photo" alt="Laimejimas"></img>
                        <p>Išlaikyti testai</p>
                        <h2>{statistika.islaikytiTestai}</h2>
                        <small>
                            {islaikymoProcentai}% visų bandymų
                        </small>
                    </div>

                </div>

                {/* Teorijos ir testų statistika */}

                <div className="progress-main-grid">

                    <section className="progress-section">
                        <h2>Mokymosi statistika</h2>
                        <p className="progress-description">
                            Tavo mokymosi veiklos apžvalga.
                        </p>

                        <div className="progress-info">
                            <div className="progress-info-heading">
                                <span>Perskaityta teorija</span>
                                <strong>{teorijosProcentai}%</strong>
                            </div>

                            <div className="progress-track">
                                <div
                                    className="progress-fill purple-fill"
                                    style={{ width: `${teorijosProcentai}%` }}
                                />
                            </div>

                            <small>
                                {statistika.perskaitytaTeorija} iš{" "}
                                {statistika.visaTeorija} medžiagų
                            </small>
                        </div>

                        <div className="progress-info">
                            <div className="progress-info-heading">
                                <span>Testų išlaikymas</span>
                                <strong>{islaikymoProcentai}%</strong>
                            </div>

                            <div className="progress-track">
                                <div
                                    className="progress-fill green-fill"
                                    style={{ width: `${islaikymoProcentai}%` }}
                                />
                            </div>

                            <small>
                                {statistika.islaikytiTestai} iš{" "}
                                {statistika.atliktiTestai} testų
                            </small>
                        </div>

                        <div className="progress-info">
                            <div className="progress-info-heading">
                                <span>Geriausias rezultatas</span>
                                <strong>
                                    {statistika.geriausiasRezultatas}%
                                </strong>
                            </div>

                            <div className="progress-track">
                                <div
                                    className="progress-fill blue-fill"
                                    style={{
                                        width: `${Math.min(
                                            100,
                                            Math.max(
                                                0,
                                                statistika.geriausiasRezultatas
                                            )
                                        )}%`
                                    }}
                                />
                            </div>
                        </div>
                    </section>

                    {/* Atsakymų statistika */}

                    <section className="progress-section">
                        <h2>Atsakymų statistika</h2>
                        <p className="progress-description">
                            Tavo atsakymų tikslumas atliktuose testuose.
                        </p>

                        <div className="answers-stat">
                            <div className="answers-stat-item">
                                <span className="answer-dot correct-dot" />
                                <div>
                                    <strong>
                                        {statistika.teisingiAtsakymai}
                                    </strong>
                                    <small>Teisingi atsakymai</small>
                                </div>
                            </div>

                            <div className="answers-stat-item">
                                <span className="answer-dot incorrect-dot" />
                                <div>
                                    <strong>
                                        {statistika.neteisingiAtsakymai}
                                    </strong>
                                    <small>Neteisingi atsakymai</small>
                                </div>
                            </div>
                        </div>

                        <div className="answer-total">
                            Iš viso atsakyta į{" "}
                            {statistika.teisingiAtsakymai +
                                statistika.neteisingiAtsakymai}{" "}
                            klausimų.
                        </div>
                    </section>

                </div>

                {/* Pažanga pagal dalykus */}

                <section className="progress-section subject-progress">
                    <h2>Pažanga pagal dalykus</h2>
                    <p className="progress-description">
                        Palygink savo rezultatus skirtinguose mokomuosiuose dalykuose.
                    </p>

                    {statistika.dalykai.length === 0 ? (
                        <p className="progress-empty">
                            Kol kas nėra pakankamai duomenų.
                        </p>
                    ) : (
                        <div className="subject-list">
                            {statistika.dalykai.map((dalykas) => (
                                <div
                                    className="subject-item"
                                    key={dalykas.dalykas}
                                >
                                    <div className="subject-heading">
                                        <strong>{dalykas.dalykas}</strong>
                                        <span>
                                        Vidurkis: {dalykas.vidurkis}%
                                    </span>
                                    </div>

                                    <div className="progress-track">
                                        <div
                                            className="progress-fill purple-fill"
                                            style={{
                                                width: `${Math.min(
                                                    100,
                                                    Math.max(0, dalykas.vidurkis)
                                                )}%`
                                            }}
                                        />
                                    </div>

                                    <div className="subject-details">
                                    <span>
                                        Atlikta testų: {dalykas.atliktiTestai}
                                    </span>
                                        <span>
                                        Teorija: {dalykas.perskaitytaTeorija}/
                                            {dalykas.visaTeorija}
                                    </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Paskutiniai testai */}

                <section className="progress-section recent-progress">
                    <h2>Paskutiniai atlikti testai</h2>
                    <p className="progress-description">
                        Peržiūrėk savo paskutinių bandymų rezultatus.
                    </p>

                    {statistika.paskutiniaiTestai.length === 0 ? (
                        <p className="progress-empty">
                            Dar neatlikai nė vieno testo.
                        </p>
                    ) : (
                        <div className="recent-test-list">
                            {statistika.paskutiniaiTestai.map((testas) => (
                                <div
                                    className="recent-test-item"
                                    key={testas.id}
                                >
                                    <div className="recent-test-info">
                                        <strong>{testas.pavadinimas}</strong>
                                        <small>
                                            {testas.dalykas} ·{" "}
                                            {new Date(testas.data).toLocaleDateString(
                                                "lt-LT"
                                            )}
                                        </small>
                                    </div>

                                    <div className="recent-test-result">
                                        <strong>{testas.procentai}%</strong>
                                        <small>
                                            {testas.surinktiTaskai}/
                                            {testas.maxTaskai} taškų
                                        </small>
                                    </div>

                                    <span
                                        className={
                                            testas.statusas === "išlaikyta"
                                                ? "test-status passed"
                                                : "test-status failed"
                                        }
                                    >
                                    {testas.statusas === "išlaikyta"
                                        ? "Išlaikyta"
                                        : "Neišlaikyta"}
                                </span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

            </div>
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

export default Progress;
