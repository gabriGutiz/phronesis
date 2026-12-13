import json

# Definition for singly-linked list.
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

# def addTwoNumbers(l1: ListNode | None, l2: ListNode | None) -> ListNode | None:
#**#
# ^ USER CODE TOKEN - CODE MUST BE PASTED HERE

test_input = ((2,4,3),(5,6,4),(7,0,8))

result = {
    "passed": True,
    "input": [
        { "name": "l1", "value": "[2,4,3]" },
        { "name": "l2", "value": "[5,6,4]" }
    ],
    "output": ""
}

def build_linked_list(values):
    head = ListNode()
    current = head
    for value in values:
        current.next = ListNode(value)
        current = current.next
    return head.next


def linked_list_to_values(node):
    values = []
    while node is not None:
        values.append(node.val)
        node = node.next
    return values


left_values, right_values, expected_output = test_input
l1 = build_linked_list(left_values)
l2 = build_linked_list(right_values)

# Keep any debug prints from the submitted solution out of the JSON result.
# import io
# import contextlib
# with contextlib.redirect_stdout(io.StringIO()):
user_result = addTwoNumbers(l1, l2)

user_output = linked_list_to_values(user_result)
result["passed"] = user_output == list(expected_output)
result["output"] = str(user_output)

print(json.dumps(result))
