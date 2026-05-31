<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Testimonial;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class TestimonialController extends Controller
{
    /**
     * List published testimonials (public)
     */
    public function published(Request $request)
    {
        $perPage = min((int) $request->query('per_page', 10), 50);

        $testimonials = Testimonial::where('is_published', true)
            ->orderBy('created_at', 'desc')
            ->paginate($perPage);

        $data = collect($testimonials->items())->map(fn ($t) => [
            'id'           => $t->id,
            'name'         => $t->name,
            'student_name' => $t->name,
            'title'        => $t->title ?? 'Happy Student',
            'testimony'    => $t->testimony,
            'content'      => $t->testimony,
            'message'      => $t->testimony,
            'rating'       => $t->rating,
            'grade'        => $t->grade ?? 'Student',
            'avatar'       => $t->avatar,
            'is_published' => $t->is_published,
            'created_at'   => $t->created_at?->toIso8601String(),
        ]);

        return response()->json([
            'data' => $data,
            'meta' => [
                'current_page' => $testimonials->currentPage(),
                'last_page'    => $testimonials->lastPage(),
                'per_page'     => $testimonials->perPage(),
                'total'        => $testimonials->total(),
            ],
        ]);
    }

    /**
     * Store a testimonial (authenticated student)
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name'     => 'required|string|max:255',
            'title'    => 'nullable|string|max:255',
            'testimony' => 'required|string|max:2000',
            'rating'   => 'nullable|integer|min:1|max:5',
            'grade'    => 'nullable|string|max:255',
        ]);

        $student = Auth::guard('sanctum')->user();

        $testimonial = Testimonial::create([
            'student_id'   => $student?->id,
            'name'         => $validated['name'],
            'title'        => $validated['title'] ?? null,
            'testimony'    => $validated['testimony'],
            'rating'       => $validated['rating'] ?? 5,
            'grade'        => $validated['grade'] ?? null,
            'is_published' => $student ? true : false,
        ]);

        return response()->json([
            'message' => 'Testimonial submitted successfully',
            'data'    => $testimonial,
        ], 201);
    }
}
