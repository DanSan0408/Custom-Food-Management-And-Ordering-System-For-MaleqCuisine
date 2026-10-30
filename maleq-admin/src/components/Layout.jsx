import Header from './Header';

export default function Layout({ children, pageTitle }) {
    return (
        <div className="min-h-screen bg-[#faf8f5] text-slate-900 flex flex-col">
            <Header pageTitle={pageTitle} />
            <main className="w-full flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in-up">
                {children}
            </main>
        </div>
    );
}
