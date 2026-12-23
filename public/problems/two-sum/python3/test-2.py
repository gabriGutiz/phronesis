import contextlib
import io
import json

#**#
# ^ USER CODE TOKEN - CODE MUST BE PASTED HERE

test_input = ([3, 2, 4], 6, [1, 2])

result = {
    "passed": True,
    "input": [
        { "name": "nums", "value": "[3,2,4]" },
        { "name": "target", "value": "6" }
    ],
    "output": ""
}

nums, target, expected_output = test_input
with contextlib.redirect_stdout(io.StringIO()):
    user_result = twoSum(nums, target)

result["passed"] = user_result == expected_output
result["output"] = str(user_result)

print(json.dumps(result))
