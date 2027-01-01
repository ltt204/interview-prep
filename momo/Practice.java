import java.util.*;

// Viết code vào từng method rồi chạy: java momo/Practice.java
public class Practice {
    static class Node {
        int val;
        Node next;

        Node(int v, Node n) {
            val = v;
            next = n;
        }
    }

    // 1. Chuỗi đọc xuôi và ngược giống nhau? Chỉ tính chữ và số, không phân biệt
    // hoa thường.
    static boolean isPalindrome(String s) {
        if (s.isEmpty())
            return true;

        s = s.toLowerCase();
        int lo = 0, hi = s.length() - 1;
        while (lo < hi) {
            if (!Character.isAlphabetic(s.charAt(hi)) && !Character.isDigit(s.charAt(hi))) {
                hi--;
                continue;
            }

            if (!Character.isAlphabetic(s.charAt(lo)) && !Character.isDigit(s.charAt(lo))) {
                lo++;
                continue;
            }

            if (s.charAt(lo) != s.charAt(hi)) {
                return false;
            }

            lo++;
            hi--;
        }

        return true;
    }

    // 2. Index của ký tự đầu tiên chỉ xuất hiện 1 lần, không có thì -1.
    static int firstUnique(String s) {
        // aaabcbwabdbba
        Map<Character, Integer> countMap = new HashMap<>();

        for (int i = 0; i < s.length(); i++) {
            if (countMap.containsKey(s.charAt(i))) {
                countMap.put(s.charAt(i), countMap.get(s.charAt(i)) + 1);
                continue;
            }
            countMap.put(s.charAt(i), 1);
        }

        for (int i = 0; i < s.length(); i++) {
            if (countMap.get(s.charAt(i)) == 1) {
                return i;
            }
        }

        return -1;
    }

    // 3. Tổng lớn nhất của một đoạn con liên tiếp (mảng có ít nhất 1 phần tử).
    static int maxSubArray(int[] a) {
        int max = Integer.MIN_VALUE, best = 0;
        for (int num : a) {
            best = Math.max(num, num + best);
            max = Math.max(max, best);
        }

        return max;
    }

    // 4. Dồn các số 0 về cuối ngay trên mảng, giữ thứ tự các số còn lại.
    static void moveZeroes(int[] a) {
        // int lo = 0;
        // while (lo < a.length) {
        // System.out.println(Arrays.toString(a));
        // if (a[lo] == 0) {
        // int hi = lo + 1;
        // while (hi < a.length && a[hi] == 0) {
        // hi++;
        // }
        // System.out.println(lo + " - " + hi);

        // if (hi == a.length) {
        // return;
        // }

        // a[lo] += a[hi];
        // a[hi] = a[lo] - a[hi];
        // a[lo] = a[lo] - a[hi];
        // }
        // lo++;
        // }

        int lo = 0;
        for (int hi = 0; hi < a.length; hi++) {
            if (a[hi] != 0) {
                a[lo] += a[hi];
                a[hi] = a[lo] - a[hi];
                a[lo] = a[lo] - a[hi];
                lo++;
            }
        }
    }

    // 5. Đảo ngược linked list, trả về head mới.
    static Node reverse(Node head) {
        throw new UnsupportedOperationException();
    }

    // 6. Số lớn thứ hai (khác số lớn nhất), không có thì null.
    static Integer secondLargest(int[] a) {
        int sec_max = Integer.MIN_VALUE, max = Integer.MIN_VALUE;

        for (int num : a) {
            if (num > max) {
                max = num;
            }

            if (num < max && num > sec_max) {
                sec_max = num;
            }
        }

        return sec_max == Integer.MIN_VALUE ? null : sec_max;
    }

    static String list(Node n) {
        var b = new StringBuilder();
        for (; n != null; n = n.next)
            b.append(n.val);
        return b.toString();
    }

    static void check(String name, java.util.function.BooleanSupplier t) {
        String r;
        try {
            r = t.getAsBoolean() ? "PASS" : "FAIL";
        } catch (UnsupportedOperationException e) {
            r = "chưa làm";
        } catch (Exception e) {
            r = "LỖI " + e;
        }
        System.out.println(name + ": " + r);
    }

    public static void main(String[] args) {
        check("1 isPalindrome",
                () -> isPalindrome("A man, a plan, a canal: Panama") && !isPalindrome("momo") && isPalindrome(""));
        check("2 firstUnique",
                () -> firstUnique("leetcode") == 0 && firstUnique("aabb") == -1 && firstUnique("aab") == 2);
        check("3 maxSubArray", () -> maxSubArray(new int[] { -2, 1, -3, 4, -1, 2, 1, -5, 4 }) == 6
                && maxSubArray(new int[] { -3, -1 }) == -1);
        check("4 moveZeroes", () -> {
            int[] a = { 0, 1, 0, 3, 12 };
            moveZeroes(a);
            return Arrays.equals(a, new int[] { 1, 3, 12, 0, 0 });
        });
        check("5 reverse", () -> list(reverse(new Node(1, new Node(2, new Node(3, null))))).equals("321")
                && reverse(null) == null);
        check("6 secondLargest", () -> Integer.valueOf(3).equals(secondLargest(new int[] { 5, 3, 5, 1 }))
                && secondLargest(new int[] { 2, 2 }) == null);
    }
}
