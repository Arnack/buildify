<div class="bg-white rounded shadow-sm p-4 mb-3">
    <h3 class="text-muted mb-3">Top Customers</h3>
    <div class="table-responsive">
        <table class="table">
            <thead>
                <tr>
                    <th>Customer</th>
                    <th>Orders Count</th>
                    <th>Rating</th>
                    <th>Registered</th>
                </tr>
            </thead>
            <tbody>
                @forelse($top_customers ?? [] as $customer)
                    <tr>
                        <td>{{ $customer->name }}</td>
                        <td>{{ $customer->customer_orders_count ?? 0 }}</td>
                        <td>
                            @if($customer->customer_rating && is_numeric($customer->customer_rating))
                                {{ round((float)$customer->customer_rating, 1) }}
                            @else
                                None
                            @endif
                        </td>
                        <td>{{ $customer->created_at->format('d.m.Y') }}</td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="4" class="text-center text-muted">No customers found</td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
