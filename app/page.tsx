export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-8">
      <div className="max-w-2xl w-full text-center">
        <h1 className="text-5xl font-extrabold text-red-500 mb-4">
          Resume Roaster 🔥
        </h1>
        <p className="text-xl text-gray-600 mb-8">
          Paste your resume and get brutally honest (and hilarious) feedback.
        </p>
        <div className="bg-white rounded-2xl shadow-md p-8 text-left">
          <textarea
            className="w-full h-48 border border-gray-200 rounded-lg p-4 text-sm text-gray-700 resize-none focus:outline-none focus:ring-2 focus:ring-red-300"
            placeholder="Paste your resume text here..."
          />
          <button className="mt-4 w-full bg-red-500 hover:bg-red-600 text-white font-semibold py-3 rounded-lg transition-colors">
            Roast My Resume
          </button>
        </div>
      </div>
    </main>
  );
}
