import java.util.*;

// Viết code vào từng method rồi chạy: java momo/Practice.java
public class Practice {
    static class Node { int val; Node next; Node(int v, Node n) { val = v; next = n; } }

    // 1. Chuỗi đọc xuôi và ngược giống nhau? Chỉ tính chữ và số, không phân biệt hoa thường.
    static boolean isPalindrome(String s) { throw new UnsupportedOperationException(); }

    // 2. Index của ký tự đầu tiên chỉ xuất hiện 1 lần, không có thì -1.
    static int firstUnique(String s) { throw new UnsupportedOperationException(); }

    // 3. Tổng lớn nhất của một đoạn con liên tiếp (mảng có ít nhất 1 phần tử).
    static int maxSubArray(int[] a) { throw new UnsupportedOperationException(); }

    // 4. Dồn các số 0 về cuối ngay trên mảng, giữ thứ tự các số còn lại.
    static void moveZeroes(int[] a) { throw new UnsupportedOperationException(); }

    // 5. Đảo ngược linked list, trả về head mới.
    static Node reverse(Node head) { throw new UnsupportedOperationException(); }

    // 6. Số lớn thứ hai (khác số lớn nhất), không có thì null.
    static Integer secondLargest(int[] a) { throw new UnsupportedOperationException(); }

    static String list(Node n) { var b = new StringBuilder(); for (; n != null; n = n.next) b.append(n.val); return b.toString(); }

    static void check(String name, java.util.function.BooleanSupplier t) {
        String r;
        try { r = t.getAsBoolean() ? "PASS" : "FAIL"; }
        catch (UnsupportedOperationException e) { r = "chưa làm"; }
        catch (Exception e) { r = "LỖI " + e; }
        System.out.println(name + ": " + r);
    }

    public static void main(String[] args) {
        check("1 isPalindrome", () -> isPalindrome("A man, a plan, a canal: Panama") && !isPalindrome("momo") && isPalindrome(""));
        check("2 firstUnique", () -> firstUnique("leetcode") == 0 && firstUnique("aabb") == -1 && firstUnique("aab") == 2);
        check("3 maxSubArray", () -> maxSubArray(new int[]{-2,1,-3,4,-1,2,1,-5,4}) == 6 && maxSubArray(new int[]{-3,-1}) == -1);
        check("4 moveZeroes", () -> { int[] a = {0,1,0,3,12}; moveZeroes(a); return Arrays.equals(a, new int[]{1,3,12,0,0}); });
        check("5 reverse", () -> list(reverse(new Node(1, new Node(2, new Node(3, null))))).equals("321") && reverse(null) == null);
        check("6 secondLargest", () -> Integer.valueOf(3).equals(secondLargest(new int[]{5,3,5,1})) && secondLargest(new int[]{2,2}) == null);
    }
}
